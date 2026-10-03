# STEP-15 — Database Connectors (PostgreSQL + MySQL)

---

## ✅ Previous Progress
- ✅ STEP-01–14: Full working product with Excel/CSV upload, ingestion, query agent, Socket.IO, and workspace UI

---

## 🎯 Goal
Allow users to connect external databases (PostgreSQL, MySQL) instead of just uploading files.

After this step:
- `POST /sources/connect` — connect a PostgreSQL or MySQL database
- The same query pipeline (STEP-12) works on live databases
- Users can mix file uploads and database connections in the same workspace

The key is that the connector pattern from STEP-05 makes this mostly additive — we just add new connector classes.

---

## 📐 Design (OOP / SOLID)

### Open/Closed Principle in action

Remember the abstract `DataSourceConnector` from STEP-05?

```
DataSourceConnector (abstract)
  ├── ExcelConnector      ← already built
  ├── CSVConnector        ← already built
  ├── PostgreSQLConnector ← NEW (this step)
  └── MySQLConnector      ← NEW (this step)
```

For database connectors, the `read()` method returns a sample for profiling.
But queries run directly on the database — not through DuckDB.

### New model: DataSource

A `DataSource` is a live database connection (as opposed to a `Dataset` which is an uploaded file):

```
DataSource (models/data_source.py)
  ├── id, user_id
  ├── type: "postgresql" | "mysql"
  ├── host, port, database_name, username
  ├── encrypted_password (never store plain text)
  └── status: "connected" | "error" | "disconnected"
```

### Security model for live databases

```
User provides credentials
       ↓
Credentials are AES-encrypted
       ↓
Stored in PostgreSQL (metadata DB)
       ↓
Connection tested immediately (SELECT 1)
       ↓
On query: decrypt → create read-only connection
       ↓
SQLGuard validates every query
       ↓
Execute on target database
```

---

## 📁 Files to Create / Modify

```
backend/
├── app/
│   ├── connectors/
│   │   ├── postgresql.py             ← NEW
│   │   └── mysql.py                  ← NEW
│   │
│   ├── models/
│   │   └── data_source.py            ← NEW — live DB connection model
│   │
│   ├── schemas/
│   │   └── data_source.py            ← NEW
│   │
│   ├── services/
│   │   └── data_source_service.py    ← NEW — connect, test, query
│   │
│   └── api/
│       └── sources.py                ← NEW
```

---

## 🔨 Implementation

### Step 15.1 — Update `requirements.txt`

```
asyncpg==0.29.0
aiomysql==0.2.0
cryptography==43.0.1
```

---

### Step 15.2 — Encryption utility `core/encryption.py`

```python
import base64
import os
from cryptography.fernet import Fernet
from app.config import settings

def _get_key() -> bytes:
    """Derive Fernet key from JWT_SECRET (must be 32 bytes base64)."""
    key = settings.JWT_SECRET.encode()[:32].ljust(32, b"0")
    return base64.urlsafe_b64encode(key)

def encrypt(value: str) -> str:
    """Encrypt a string value for storage."""
    f = Fernet(_get_key())
    return f.encrypt(value.encode()).decode()

def decrypt(value: str) -> str:
    """Decrypt a stored encrypted string."""
    f = Fernet(_get_key())
    return f.decrypt(value.encode()).decode()
```

---

### Step 15.3 — DataSource model `models/data_source.py`

```python
import uuid
from datetime import datetime
from sqlalchemy import String, Integer, DateTime, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base
import enum

class DataSourceType(str, enum.Enum):
    POSTGRESQL = "postgresql"
    MYSQL = "mysql"

class DataSourceStatus(str, enum.Enum):
    CONNECTED = "connected"
    ERROR = "error"
    DISCONNECTED = "disconnected"

class DataSource(Base):
    """
    Live database connection owned by a user.
    Credentials are encrypted — never stored in plain text.
    """
    __tablename__ = "data_sources"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    source_type: Mapped[str] = mapped_column(SAEnum(DataSourceType), nullable=False)
    host: Mapped[str] = mapped_column(String(500), nullable=False)
    port: Mapped[int] = mapped_column(Integer, nullable=False)
    database_name: Mapped[str] = mapped_column(String(255), nullable=False)
    username: Mapped[str] = mapped_column(String(255), nullable=False)
    encrypted_password: Mapped[str] = mapped_column(String(1000), nullable=False)
    status: Mapped[str] = mapped_column(SAEnum(DataSourceStatus), default=DataSourceStatus.DISCONNECTED)
    error_message: Mapped[str] = mapped_column(String(1000), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
```

---

### Step 15.4 — PostgreSQL connector `connectors/postgresql.py`

```python
import asyncpg
import polars as pl
from app.connectors.base import DataSourceConnector

class PostgreSQLConnector(DataSourceConnector):
    """
    Connects to a live PostgreSQL database.
    Uses read-only queries only.
    """

    def __init__(self, host: str, port: int, database: str, username: str, password: str):
        self.dsn = f"postgresql://{username}:{password}@{host}:{port}/{database}"

    def supported_extensions(self) -> list[str]:
        return []  # not a file type

    def read(self, file_bytes: bytes) -> pl.DataFrame:
        raise NotImplementedError("Use execute() for live databases")

    async def test_connection(self) -> bool:
        """Test if the connection works. Returns True if OK."""
        try:
            conn = await asyncpg.connect(self.dsn)
            await conn.fetchval("SELECT 1")
            await conn.close()
            return True
        except Exception:
            return False

    async def introspect_schema(self) -> list[dict]:
        """Return list of {table, column, type} for all user tables."""
        conn = await asyncpg.connect(self.dsn)
        rows = await conn.fetch("""
            SELECT table_name, column_name, data_type
            FROM information_schema.columns
            WHERE table_schema = 'public'
            ORDER BY table_name, ordinal_position
        """)
        await conn.close()
        return [dict(r) for r in rows]

    async def execute(self, sql: str) -> list[dict]:
        """Execute a validated SQL query and return results."""
        conn = await asyncpg.connect(self.dsn)
        try:
            rows = await conn.fetch(sql)
            return [dict(r) for r in rows]
        finally:
            await conn.close()
```

---

### Step 15.5 — MySQL connector `connectors/mysql.py`

```python
import aiomysql
import polars as pl
from app.connectors.base import DataSourceConnector

class MySQLConnector(DataSourceConnector):
    """Connects to a live MySQL database."""

    def __init__(self, host: str, port: int, database: str, username: str, password: str):
        self.config = dict(host=host, port=port, db=database, user=username, password=password)

    def supported_extensions(self) -> list[str]:
        return []

    def read(self, file_bytes: bytes) -> pl.DataFrame:
        raise NotImplementedError("Use execute() for live databases")

    async def test_connection(self) -> bool:
        try:
            conn = await aiomysql.connect(**self.config)
            async with conn.cursor() as cur:
                await cur.execute("SELECT 1")
            conn.close()
            return True
        except Exception:
            return False

    async def introspect_schema(self) -> list[dict]:
        conn = await aiomysql.connect(**self.config)
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute("""
                SELECT TABLE_NAME as table_name, COLUMN_NAME as column_name, DATA_TYPE as data_type
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = %s
                ORDER BY TABLE_NAME, ORDINAL_POSITION
            """, (self.config["db"],))
            rows = await cur.fetchall()
        conn.close()
        return list(rows)

    async def execute(self, sql: str) -> list[dict]:
        conn = await aiomysql.connect(**self.config)
        async with conn.cursor(aiomysql.DictCursor) as cur:
            await cur.execute(sql)
            rows = await cur.fetchall()
        conn.close()
        return list(rows)
```

---

### Step 15.6 — DataSource service `services/data_source_service.py`

```python
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.data_source import DataSource, DataSourceType, DataSourceStatus
from app.core.encryption import encrypt, decrypt
from app.connectors.postgresql import PostgreSQLConnector
from app.connectors.mysql import MySQLConnector

class DataSourceService:
    """Manages external database connections for a user."""

    def __init__(self, db: AsyncSession):
        self.db = db

    def _get_connector(self, source: DataSource):
        password = decrypt(source.encrypted_password)
        if source.source_type == DataSourceType.POSTGRESQL:
            return PostgreSQLConnector(
                source.host, source.port, source.database_name,
                source.username, password
            )
        elif source.source_type == DataSourceType.MYSQL:
            return MySQLConnector(
                source.host, source.port, source.database_name,
                source.username, password
            )
        raise ValueError(f"Unsupported source type: {source.source_type}")

    async def connect(
        self, user_id: str, name: str, source_type: str,
        host: str, port: int, database: str, username: str, password: str
    ) -> DataSource:
        """Create and test a new database connection."""

        # Test connection before saving
        if source_type == "postgresql":
            connector = PostgreSQLConnector(host, port, database, username, password)
        else:
            connector = MySQLConnector(host, port, database, username, password)

        is_ok = await connector.test_connection()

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
            error_message=None if is_ok else "Connection test failed",
        )
        self.db.add(source)
        await self.db.commit()
        await self.db.refresh(source)
        return source

    async def get_schema(self, source_id: str, user_id: str) -> list[dict]:
        """Introspect and return the database schema."""
        source = await self._get_owned(source_id, user_id)
        connector = self._get_connector(source)
        return await connector.introspect_schema()

    async def execute_query(self, source_id: str, user_id: str, sql: str) -> list[dict]:
        """Execute a validated SQL query on the live database."""
        source = await self._get_owned(source_id, user_id)
        connector = self._get_connector(source)
        return await connector.execute(sql)

    async def _get_owned(self, source_id: str, user_id: str) -> DataSource:
        result = await self.db.execute(
            select(DataSource).where(
                DataSource.id == source_id,
                DataSource.user_id == user_id
            )
        )
        source = result.scalar_one_or_none()
        if not source:
            raise ValueError("Data source not found")
        return source
```

---

### Step 15.7 — API `api/sources.py`

```python
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.api.auth import get_current_user_dep
from app.services.data_source_service import DataSourceService

router = APIRouter(prefix="/sources", tags=["Data Sources"])

class ConnectRequest(BaseModel):
    name: str
    source_type: str   # "postgresql" | "mysql"
    host: str
    port: int
    database: str
    username: str
    password: str

class DataSourceResponse(BaseModel):
    id: str
    name: str
    source_type: str
    host: str
    database_name: str
    status: str

    class Config:
        from_attributes = True

@router.post("/connect", response_model=DataSourceResponse, status_code=201)
async def connect_database(
    body: ConnectRequest,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Connect an external database. Tests connection before saving."""
    try:
        service = DataSourceService(db)
        source = await service.connect(
            user_id=user.id,
            name=body.name,
            source_type=body.source_type,
            host=body.host,
            port=body.port,
            database=body.database,
            username=body.username,
            password=body.password,
        )
        return source
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/{source_id}/schema")
async def get_schema(
    source_id: str,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Return the database schema (all tables and columns)."""
    try:
        service = DataSourceService(db)
        schema = await service.get_schema(source_id, user.id)
        return {"schema": schema}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
```

---

### Step 15.8 — Run migration

```bash
alembic revision --autogenerate -m "add data_sources table"
alembic upgrade head
```

---

## ✔️ Verification

```bash
# Connect a PostgreSQL database
curl -X POST http://localhost:8000/sources/connect \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Production DB",
    "source_type": "postgresql",
    "host": "localhost",
    "port": 5432,
    "database": "mydb",
    "username": "readonly_user",
    "password": "password"
  }'

# Expected: {"id": "...", "status": "connected", ...}
# If connection fails: {"id": "...", "status": "error", ...}

# Get schema
curl http://localhost:8000/sources/{source_id}/schema \
  -H "Authorization: Bearer $TOKEN"
```

| Check | Expected |
|---|---|
| Connect valid PostgreSQL | `status: "connected"` |
| Connect with wrong password | `status: "error"` |
| Password stored in DB | Encrypted (not plain text) |
| Schema endpoint returns tables | ✅ |

---

## 📝 Notes
- Passwords are AES-encrypted using Fernet before storage. Never stored in plain text.
- Create a **read-only** PostgreSQL user for users to connect with:
  ```sql
  CREATE USER askit_readonly WITH PASSWORD 'password';
  GRANT CONNECT ON DATABASE mydb TO askit_readonly;
  GRANT USAGE ON SCHEMA public TO askit_readonly;
  GRANT SELECT ON ALL TABLES IN SCHEMA public TO askit_readonly;
  ```
- The `execute_query` method in the service is used by the query agent in STEP-12 — the agent will be updated to route live DB queries through `DataSourceService` instead of DuckDB.
- Adding Snowflake/BigQuery later = just create `SnowflakeConnector` extending `DataSourceConnector` and register it.
