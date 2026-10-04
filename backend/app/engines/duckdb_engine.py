import duckdb
import threading
from pathlib import Path
import os
import logging

logger = logging.getLogger(__name__)

PARQUET_DATA_DIR = Path("data/parquet")
PARQUET_DATA_DIR.mkdir(parents=True, exist_ok=True)

_lock = threading.Lock()
_connection: duckdb.DuckDBPyConnection | None = None


def _sync_views(conn: duckdb.DuckDBPyConnection) -> None:
    """Register all parquet files found in data/parquet directory as views."""
    try:
        if PARQUET_DATA_DIR.exists():
            for parquet_file in PARQUET_DATA_DIR.glob("*.parquet"):
                table_name = parquet_file.stem
                clean_path = parquet_file.as_posix()
                conn.execute(f"""
                    CREATE OR REPLACE VIEW "{table_name}"
                    AS SELECT * FROM read_parquet('{clean_path}')
                """)
    except Exception as e:
        logger.warning(f"Failed to sync DuckDB parquet views: {e}")


def get_connection() -> duckdb.DuckDBPyConnection:
    """
    Get an in-memory thread-safe DuckDB connection for the current process.
    Querying persistent local Parquet files via in-memory DuckDB completely
    eliminates cross-process file lock conflicts between Celery and Uvicorn.
    """
    global _connection
    with _lock:
        if _connection is None:
            _connection = duckdb.connect(":memory:")
            _sync_views(_connection)
        return _connection


class DuckDBEngine:
    """
    Wrapper around DuckDB for AskIt.
    Handles table registration and high-performance columnar query execution.
    """

    def __init__(self):
        self.conn = get_connection()

    def register_parquet(self, table_name: str, parquet_path: str) -> None:
        """
        Register a Parquet file as a DuckDB view.
        """
        clean_path = str(parquet_path).replace("\\", "/")
        with _lock:
            self.conn.execute(f"""
                CREATE OR REPLACE VIEW "{table_name}"
                AS SELECT * FROM read_parquet('{clean_path}')
            """)

    def execute(self, sql: str) -> list[dict]:
        """Execute SQL and return results as list of dicts."""
        result = self.conn.execute(sql)
        cols = [desc[0] for desc in result.description]
        rows = result.fetchall()
        return [dict(zip(cols, row)) for row in rows]

    def _ensure_table_view(self, table_name: str) -> bool:
        """Ensure a local parquet file view is registered in this connection."""
        local_path = PARQUET_DATA_DIR / f"{table_name}.parquet"
        if local_path.exists():
            clean_path = local_path.as_posix()
            with _lock:
                self.conn.execute(f"""
                    CREATE OR REPLACE VIEW "{table_name}"
                    AS SELECT * FROM read_parquet('{clean_path}')
                """)
            return True
        return False

    def get_schema(self, table_name: str) -> list[dict]:
        """Return column names and types for a registered table/view."""
        self._ensure_table_view(table_name)
        result = self.conn.execute(f'DESCRIBE "{table_name}"')
        return [{"column": row[0], "type": row[1]} for row in result.fetchall()]

    def table_exists(self, table_name: str) -> bool:
        """Check if a table or view is registered in DuckDB."""
        if self._ensure_table_view(table_name):
            return True
        result = self.conn.execute(
            "SELECT COUNT(*) FROM information_schema.tables WHERE table_name = ?",
            [table_name],
        )
        return result.fetchone()[0] > 0

    def is_table_queryable(self, table_name: str) -> bool:
        """Check if a table exists and can be successfully queried without error."""
        self._ensure_table_view(table_name)
        try:
            self.conn.execute(f'SELECT 1 FROM "{table_name}" LIMIT 1')
            return True
        except Exception:
            return False

    def drop_table(self, table_name: str) -> None:
        """Drop a table or view and delete its local parquet cache if it exists."""
        with _lock:
            self.conn.execute(f'DROP VIEW IF EXISTS "{table_name}"')
            self.conn.execute(f'DROP TABLE IF EXISTS "{table_name}"')

        local_path = PARQUET_DATA_DIR / f"{table_name}.parquet"
        if local_path.exists():
            try:
                local_path.unlink()
            except OSError:
                pass


async def ensure_dataset_in_duckdb(dataset_id: str, table_name: str | None = None) -> bool:
    """
    Ensures that a dataset's parquet file is present locally and registered as a view in DuckDB.
    If the local parquet file is missing, automatically downloads it from MinIO/S3 and registers it.
    """
    if not table_name:
        table_name = f"dataset_{dataset_id.replace('-', '_')}"

    engine = DuckDBEngine()
    if engine.is_table_queryable(table_name):
        return True

    local_path = PARQUET_DATA_DIR / f"{table_name}.parquet"
    if local_path.exists():
        engine.register_parquet(table_name, str(local_path))
        if engine.is_table_queryable(table_name):
            return True

    # Download from MinIO storage
    try:
        from app.core.database import AsyncSessionLocal
        from app.models.dataset import Dataset
        from app.services.storage_service import storage_service
        from sqlalchemy import select

        async with AsyncSessionLocal() as db:
            res = await db.execute(select(Dataset).where(Dataset.id == dataset_id))
            ds = res.scalar_one_or_none()
            if ds and ds.parquet_key:
                logger.info(f"Hydrating parquet for '{table_name}' from MinIO key '{ds.parquet_key}'...")
                data = await storage_service.download(ds.parquet_key)
                with open(local_path, "wb") as f:
                    f.write(data)
                engine.register_parquet(table_name, str(local_path))
                logger.info(f"Successfully registered '{table_name}' in DuckDB ({len(data)} bytes).")
                return True
            else:
                logger.warning(f"Dataset '{dataset_id}' not found or has no parquet_key.")
    except Exception as e:
        logger.error(f"Failed to hydrate dataset '{table_name}' into DuckDB: {e}")

    return False

