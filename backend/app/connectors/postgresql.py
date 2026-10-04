import urllib.parse
from typing import List, Dict, Any, Optional, Tuple
import asyncpg
import polars as pl
from app.connectors.base import DataSourceConnector


class PostgreSQLConnector(DataSourceConnector):
    """
    Connects to a live PostgreSQL database via asyncpg.
    Enforces read queries and provides schema introspection.
    """

    def __init__(self, host: str, port: int, database: str, username: str, password: str):
        self.host = host
        self.port = port
        self.database = database
        self.username = username
        self.password = password
        
        user_enc = urllib.parse.quote_plus(username)
        pwd_enc = urllib.parse.quote_plus(password)
        self.dsn = f"postgresql://{user_enc}:{pwd_enc}@{host}:{port}/{database}"

    def supported_extensions(self) -> list[str]:
        return []

    def read(self, file_bytes: bytes) -> pl.DataFrame:
        raise NotImplementedError("Use execute() for live databases")

    async def test_connection(self) -> Tuple[bool, Optional[str]]:
        """Test if the database connection works. Returns (is_ok, error_message)."""
        try:
            conn = await asyncpg.connect(self.dsn, timeout=10)
            await conn.fetchval("SELECT 1")
            await conn.close()
            return True, None
        except Exception as e:
            return False, str(e)

    async def introspect_schema(self) -> List[Dict[str, Any]]:
        """Return list of {table_name, column_name, data_type} for all user tables."""
        conn = await asyncpg.connect(self.dsn, timeout=15)
        try:
            rows = await conn.fetch("""
                SELECT table_name, column_name, data_type
                FROM information_schema.columns
                WHERE table_schema = 'public'
                ORDER BY table_name, ordinal_position
            """)
            return [dict(r) for r in rows]
        finally:
            await conn.close()

    async def execute(self, sql: str, limit: int = 1000) -> List[Dict[str, Any]]:
        """Execute a validated SQL query on the live database."""
        conn = await asyncpg.connect(self.dsn, timeout=30)
        try:
            # Set read-only session for added safety
            await conn.execute("SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY;")
            rows = await conn.fetch(sql)
            results = [dict(r) for r in rows[:limit]]
            # Convert non-serializable objects (like datetime, decimal, uuid) to string/primitives if needed
            cleaned = []
            for row in results:
                cleaned.append({k: (str(v) if hasattr(v, "isoformat") else v) for k, v in row.items()})
            return cleaned
        finally:
            await conn.close()
