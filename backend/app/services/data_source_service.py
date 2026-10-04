from typing import List, Optional, Dict, Any, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.models.data_source import DataSource, DataSourceType, DataSourceStatus
from app.core.encryption import encrypt, decrypt
from app.connectors.postgresql import PostgreSQLConnector
from app.connectors.mysql import MySQLConnector


class DataSourceService:
    """
    Manages external live database connections (PostgreSQL, MySQL).
    Handles password encryption, connection verification, schema introspection, and read-only query execution.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    def _get_connector(self, source: DataSource):
        password = decrypt(source.encrypted_password)
        if source.source_type == DataSourceType.POSTGRESQL or source.source_type == "postgresql":
            return PostgreSQLConnector(
                host=source.host,
                port=source.port,
                database=source.database_name,
                username=source.username,
                password=password,
            )
        elif source.source_type == DataSourceType.MYSQL or source.source_type == "mysql":
            return MySQLConnector(
                host=source.host,
                port=source.port,
                database=source.database_name,
                username=source.username,
                password=password,
            )
        raise ValueError(f"Unsupported data source type: {source.source_type}")

    async def test_credentials(
        self,
        source_type: str,
        host: str,
        port: int,
        database: str,
        username: str,
        password: str,
    ) -> Tuple[bool, Optional[str]]:
        """Test credentials without saving."""
        if source_type in (DataSourceType.POSTGRESQL, "postgresql"):
            connector = PostgreSQLConnector(host, port, database, username, password)
        elif source_type in (DataSourceType.MYSQL, "mysql"):
            connector = MySQLConnector(host, port, database, username, password)
        else:
            return False, f"Unsupported source type: {source_type}"

        return await connector.test_connection()

    async def connect(
        self,
        user_id: str,
        name: str,
        source_type: str,
        host: str,
        port: int,
        database: str,
        username: str,
        password: str,
    ) -> DataSource:
        """Create and test a new database connection. Stores encrypted password."""
        is_ok, err = await self.test_credentials(
            source_type=source_type,
            host=host,
            port=port,
            database=database,
            username=username,
            password=password,
        )

        source = DataSource(
            user_id=user_id,
            name=name,
            source_type=source_type,
            host=host,
            port=port,
            database_name=database,
            username=username,
            encrypted_password=encrypt(password),
            status=DataSourceStatus.CONNECTED if is_ok else DataSourceStatus.ERROR,
            error_message=None if is_ok else (err or "Connection test failed"),
        )
        self.db.add(source)
        await self.db.commit()
        await self.db.refresh(source)
        return source

    async def list_sources(self, user_id: str) -> List[DataSource]:
        """List all data sources for a user."""
        res = await self.db.execute(
            select(DataSource)
            .where(DataSource.user_id == user_id)
            .order_by(desc(DataSource.created_at))
        )
        return list(res.scalars().all())

    async def get_source(self, source_id: str, user_id: str) -> Optional[DataSource]:
        """Retrieve a specific data source owned by the user."""
        res = await self.db.execute(
            select(DataSource).where(
                DataSource.id == source_id,
                DataSource.user_id == user_id,
            )
        )
        return res.scalar_one_or_none()

    async def get_schema(self, source_id: str, user_id: str) -> List[Dict[str, Any]]:
        """Introspect database schema (tables and columns)."""
        source = await self.get_source(source_id, user_id)
        if not source:
            raise ValueError("Data source not found")
        connector = self._get_connector(source)
        return await connector.introspect_schema()

    async def execute_query(
        self, source_id: str, user_id: str, sql: str, limit: int = 1000
    ) -> List[Dict[str, Any]]:
        """Execute a validated query on the live database."""
        source = await self.get_source(source_id, user_id)
        if not source:
            raise ValueError("Data source not found")
        connector = self._get_connector(source)
        return await connector.execute(sql, limit=limit)

    async def delete_source(self, source_id: str, user_id: str) -> bool:
        """Delete a data source."""
        source = await self.get_source(source_id, user_id)
        if not source:
            return False
        await self.db.delete(source)
        await self.db.commit()
        return True
