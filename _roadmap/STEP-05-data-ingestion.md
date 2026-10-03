# STEP-05 — Data Ingestion (Excel/CSV → Parquet + DuckDB)

---

## ✅ Previous Progress
- ✅ STEP-01: Infrastructure running
- ✅ STEP-02: Backend auth
- ✅ STEP-03: Frontend auth UI
- ✅ STEP-04: File upload → MinIO + `datasets` DB record with `status: "uploaded"`

---

## 🎯 Goal
After a file is uploaded, convert it from Excel/CSV → **Parquet** format and register it in **DuckDB**.

Why?
- Excel/CSV are slow to query repeatedly
- Parquet is columnar → 10-100x faster for analytics
- DuckDB can query Parquet directly with full SQL support

After this step:
- A background job picks up `UPLOADED` datasets
- Converts them to Parquet stored in MinIO
- Registers the Parquet path in DuckDB
- Updates dataset status to `READY`

---

## 📐 Design (OOP / SOLID)

### Open/Closed Principle — Connector pattern

Every file type gets its own connector class.
Adding CSV or JSON later = add a new class, don't modify existing ones.

```
DataSourceConnector (abstract base)  ← defines the interface
     ↓
ExcelConnector     ← reads .xlsx files
CSVConnector       ← reads .csv files
     ↓
Both produce → Polars DataFrame → Parquet
```

### Full flow

```
User uploads file (STEP-04)
       ↓
Dataset status = UPLOADED
       ↓
IngestionJob picks it up (Celery worker)
       ↓
Downloads raw file from MinIO
       ↓
Connector reads file → Polars DataFrame
       ↓
Normalize types (detect dates, numbers, strings)
       ↓
Save as Parquet to MinIO
       ↓
Register path in DuckDB catalog
       ↓
Dataset status = READY
```

---

## 📁 Files to Create / Modify

```
backend/
├── app/
│   ├── connectors/
│   │   ├── __init__.py
│   │   ├── base.py          ← abstract DataSourceConnector
│   │   ├── excel.py         ← ExcelConnector
│   │   └── csv_connector.py ← CSVConnector
│   │
│   ├── engines/
│   │   ├── __init__.py
│   │   └── duckdb_engine.py ← DuckDB wrapper
│   │
│   ├── workers/
│   │   ├── __init__.py
│   │   └── ingestion.py     ← Celery task
│   │
│   └── services/
│       └── ingestion_service.py  ← orchestrates the conversion
```

---

## 🔨 Implementation

### Step 5.1 — Update `requirements.txt`

```
polars==1.7.1
openpyxl==3.1.5
duckdb==1.1.1
celery==5.4.0
redis==5.1.1
```

---

### Step 5.2 — Abstract connector `connectors/base.py`

```python
from abc import ABC, abstractmethod
import polars as pl

class DataSourceConnector(ABC):
    """
    Abstract base for all data source connectors.

    Any new file type (JSON, Parquet, Google Sheets) just needs to
    implement this interface — no changes to ingestion logic needed.

    This is the Open/Closed Principle in action.
    """

    @abstractmethod
    def read(self, file_bytes: bytes) -> pl.DataFrame:
        """
        Read raw file bytes and return a Polars DataFrame.
        The DataFrame is the single common language between all connectors.
        """
        pass

    @abstractmethod
    def supported_extensions(self) -> list[str]:
        """Return file extensions this connector handles, e.g. ['xlsx', 'xls']"""
        pass
```

---

### Step 5.3 — Excel connector `connectors/excel.py`

```python
import polars as pl
import io
from app.connectors.base import DataSourceConnector

class ExcelConnector(DataSourceConnector):
    """
    Reads Excel files (.xlsx, .xls) and returns a Polars DataFrame.
    Handles multi-sheet files by reading the first sheet.
    For multi-sheet support, this can be extended later.
    """

    def supported_extensions(self) -> list[str]:
        return ["xlsx", "xls"]

    def read(self, file_bytes: bytes) -> pl.DataFrame:
        # Use openpyxl as the engine (installed via polars[xlsx2csv])
        df = pl.read_excel(io.BytesIO(file_bytes), engine="openpyxl")
        df = self._clean(df)
        return df

    def _clean(self, df: pl.DataFrame) -> pl.DataFrame:
        """Strip whitespace from column names and remove fully empty rows."""
        # Clean column names
        df = df.rename({col: col.strip().replace(" ", "_").lower() for col in df.columns})
        # Drop rows where ALL values are null
        df = df.filter(~pl.all_horizontal(pl.all().is_null()))
        return df
```

---

### Step 5.4 — CSV connector `connectors/csv_connector.py`

```python
import polars as pl
import io
from app.connectors.base import DataSourceConnector

class CSVConnector(DataSourceConnector):
    """
    Reads CSV files with automatic delimiter and encoding detection.
    Polars handles most edge cases out of the box.
    """

    def supported_extensions(self) -> list[str]:
        return ["csv"]

    def read(self, file_bytes: bytes) -> pl.DataFrame:
        df = pl.read_csv(
            io.BytesIO(file_bytes),
            infer_schema_length=10000,  # use first 10k rows to infer types
            try_parse_dates=True,       # automatically detect date columns
            ignore_errors=True,         # skip malformed rows rather than crash
        )
        df = self._clean(df)
        return df

    def _clean(self, df: pl.DataFrame) -> pl.DataFrame:
        df = df.rename({col: col.strip().replace(" ", "_").lower() for col in df.columns})
        df = df.filter(~pl.all_horizontal(pl.all().is_null()))
        return df
```

---

### Step 5.5 — Connector factory `connectors/__init__.py`

```python
from app.connectors.base import DataSourceConnector
from app.connectors.excel import ExcelConnector
from app.connectors.csv_connector import CSVConnector

# Registry: file extension → connector class
_REGISTRY: dict[str, type[DataSourceConnector]] = {}

def _register(connector_class: type[DataSourceConnector]):
    instance = connector_class()
    for ext in instance.supported_extensions():
        _REGISTRY[ext] = connector_class

# Register all connectors
_register(ExcelConnector)
_register(CSVConnector)

def get_connector(file_type: str) -> DataSourceConnector:
    """
    Get the right connector for a file type.
    Adding a new file type = add a new class + register it here.
    No other code changes needed.
    """
    cls = _REGISTRY.get(file_type.lower())
    if not cls:
        raise ValueError(f"No connector found for file type: {file_type}")
    return cls()
```

---

### Step 5.6 — DuckDB engine `engines/duckdb_engine.py`

```python
import duckdb
from pathlib import Path

# DuckDB in-process database — one per worker
# In production, use a shared DuckDB file or MotherDuck
_DB_PATH = "askit.duckdb"

def get_connection() -> duckdb.DuckDBPyConnection:
    """Get a DuckDB connection. Thread-safe singleton."""
    return duckdb.connect(_DB_PATH)

class DuckDBEngine:
    """
    Wrapper around DuckDB for AskIt.
    Handles table registration and query execution.
    Later this can be swapped for ClickHouse without changing agent code.
    """

    def __init__(self):
        self.conn = get_connection()

    def register_parquet(self, table_name: str, parquet_path: str) -> None:
        """
        Register a Parquet file as a DuckDB table.
        The table_name must be unique per dataset.
        """
        # Use CREATE VIEW so we always read the latest Parquet
        self.conn.execute(f"""
            CREATE OR REPLACE VIEW "{table_name}"
            AS SELECT * FROM read_parquet('{parquet_path}')
        """)

    def execute(self, sql: str) -> list[dict]:
        """Execute SQL and return results as list of dicts."""
        result = self.conn.execute(sql)
        cols = [desc[0] for desc in result.description]
        rows = result.fetchall()
        return [dict(zip(cols, row)) for row in rows]

    def get_schema(self, table_name: str) -> list[dict]:
        """Return column names and types for a table."""
        result = self.conn.execute(f'DESCRIBE "{table_name}"')
        return [{"column": row[0], "type": row[1]} for row in result.fetchall()]
```

---

### Step 5.7 — Ingestion service `services/ingestion_service.py`

```python
import io
import tempfile
import os
from sqlalchemy.ext.asyncio import AsyncSession
from app.connectors import get_connector
from app.services.storage_service import storage_service
from app.repositories.dataset_repo import DatasetRepository
from app.models.dataset import DatasetStatus
from app.engines.duckdb_engine import DuckDBEngine

class IngestionService:
    """
    Orchestrates the full ingestion pipeline:
    raw file → Polars DataFrame → Parquet → DuckDB
    """

    def __init__(self, db: AsyncSession):
        self.repo = DatasetRepository(db)
        self.duckdb = DuckDBEngine()

    async def ingest(self, dataset_id: str) -> None:
        """
        Main entry point for ingestion.
        Called by the Celery worker after upload.
        """
        # 1. Load dataset metadata
        from sqlalchemy import select
        from app.models.dataset import Dataset
        result = await db_session_for_sync(dataset_id)  # see worker below
        dataset = result

        await self.repo.update_status(dataset_id, DatasetStatus.PROCESSING)

        try:
            # 2. Download raw file from MinIO
            raw_bytes = await self._download(dataset.file_key)

            # 3. Read with the right connector
            connector = get_connector(dataset.file_type)
            df = connector.read(raw_bytes)

            # 4. Save as Parquet to MinIO
            parquet_key = dataset.file_key.replace("/raw/", "/parquet/").rsplit(".", 1)[0] + ".parquet"
            parquet_bytes = df.write_parquet(None)  # returns bytes
            await storage_service.upload(parquet_bytes, parquet_key, "application/octet-stream")

            # 5. Register in DuckDB
            # DuckDB reads directly from MinIO via S3 path or local temp file
            with tempfile.NamedTemporaryFile(suffix=".parquet", delete=False) as tmp:
                tmp.write(parquet_bytes)
                tmp_path = tmp.name

            table_name = f"dataset_{dataset_id.replace('-', '_')}"
            self.duckdb.register_parquet(table_name, tmp_path)
            os.unlink(tmp_path)

            # 6. Mark as ready
            await self.repo.update_status(dataset_id, DatasetStatus.READY)

        except Exception as e:
            await self.repo.update_status(dataset_id, DatasetStatus.ERROR)
            raise
```

---

### Step 5.8 — Celery worker `workers/ingestion.py`

```python
from celery import Celery
from app.config import settings
import asyncio

# Celery app with Redis as broker
celery_app = Celery(
    "askit_workers",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

@celery_app.task(name="ingest_dataset")
def ingest_dataset(dataset_id: str):
    """
    Background task: convert raw uploaded file to Parquet.
    Called automatically after a file is uploaded.
    """
    from app.core.database import AsyncSessionLocal
    from app.services.ingestion_service import IngestionService

    async def _run():
        async with AsyncSessionLocal() as db:
            service = IngestionService(db)
            # We need dataset metadata; get it from DB
            from sqlalchemy import select
            from app.models.dataset import Dataset
            result = await db.execute(select(Dataset).where(Dataset.id == dataset_id))
            dataset = result.scalar_one_or_none()
            if dataset:
                await service.ingest_from_dataset(dataset)

    asyncio.run(_run())
```

---

### Step 5.9 — Trigger ingestion after upload

Update `services/dataset_service.py` — after saving the DB record, send the Celery task:

```python
# At the bottom of upload_file():
from app.workers.ingestion import ingest_dataset
ingest_dataset.delay(dataset.id)  # fires background job
return dataset
```

---

### Step 5.10 — Run Celery worker

```bash
# In a separate terminal
cd backend
celery -A app.workers.ingestion.celery_app worker --loglevel=info
```

---

## ✔️ Verification

```bash
# 1. Upload a CSV file (from STEP-04)
# 2. Check dataset status immediately → should be "processing"
# 3. Wait 5 seconds
# 4. Check status again → should be "ready"

curl http://localhost:8000/datasets/{dataset_id} \
  -H "Authorization: Bearer $TOKEN"
# Expected: {"status": "ready", ...}

# 5. Confirm DuckDB can query it
python -c "
import duckdb
conn = duckdb.connect('backend/askit.duckdb')
print(conn.execute('SHOW TABLES').fetchall())
"
# Expected: [('dataset_...',)]
```

| Check | Expected |
|---|---|
| Upload CSV → wait 5s → status | `ready` |
| Upload XLSX → wait 5s → status | `ready` |
| DuckDB SHOW TABLES | Dataset table appears |
| Celery logs | `Task ingest_dataset succeeded` |

---

## 📝 Notes
- The `DataSourceConnector` pattern is the most important architectural decision here.
  Adding JSON, Google Sheets, or Parquet support later = create a new connector class + register it.
- DuckDB stores Parquet path locally for now. In STEP-15, we'll configure DuckDB to read directly from MinIO using the S3 extension.
- Celery uses Redis as the task queue. Each worker is stateless — you can run 10 workers in parallel for large files.
- For very large files (>500MB), Polars uses lazy/streaming mode automatically. No code changes needed.
