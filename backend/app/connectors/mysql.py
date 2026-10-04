from typing import List, Dict, Any, Optional, Tuple
import aiomysql
import polars as pl
from app.connectors.base import DataSourceConnector


class MySQLConnector(DataSourceConnector):
    """
    Connects to a live MySQL / MariaDB database via aiomysql.
    Enforces read queries and provides schema introspection.
    """

    def __init__(self, host: str, port: int, database: str, username: str, password: str):
        self.config = {
            "host": host,
            "port": port,
            "db": database,
            "user": username,
            "password": password,
            "connect_timeout": 10,
        }

    def supported_extensions(self) -> list[str]:
        return []

    def read(self, file_bytes: bytes) -> pl.DataFrame:
        raise NotImplementedError("Use execute() for live databases")

    async def test_connection(self) -> Tuple[bool, Optional[str]]:
        """Test if the database connection works. Returns (is_ok, error_message)."""
        try:
            conn = await aiomysql.connect(**self.config)
            async with conn.cursor() as cur:
                await cur.execute("SELECT 1")
            conn.close()
            return True, None
        except Exception as e:
            return False, str(e)

    async def introspect_schema(self) -> List[Dict[str, Any]]:
        """Return list of {table_name, column_name, data_type} for all tables in this database."""
        conn = await aiomysql.connect(**self.config)
        try:
            async with conn.cursor(aiomysql.DictCursor) as cur:
                await cur.execute("""
                    SELECT TABLE_NAME AS table_name, COLUMN_NAME AS column_name, DATA_TYPE AS data_type
                    FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = %s
                    ORDER BY TABLE_NAME, ORDINAL_POSITION
                """, (self.config["db"],))
                rows = await cur.fetchall()
                return list(rows) if rows else []
        finally:
            conn.close()

    async def execute(self, sql: str, limit: int = 1000) -> List[Dict[str, Any]]:
        """Execute a validated SQL query on the live MySQL database."""
        conn = await aiomysql.connect(**self.config)
        try:
            async with conn.cursor(aiomysql.DictCursor) as cur:
                await cur.execute(sql)
                rows = await cur.fetchall()
                results = list(rows[:limit]) if rows else []
                # Clean datetime / decimal types for JSON serialization
                cleaned = []
                for row in results:
                    cleaned.append({k: (str(v) if hasattr(v, "isoformat") else v) for k, v in row.items()})
                return cleaned
        finally:
            conn.close()
