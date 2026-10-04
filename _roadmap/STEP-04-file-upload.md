# STEP-04 — File Upload API + MinIO Storage `[✅ COMPLETED]`

---

## ✅ Previous Progress
- ✅ STEP-01: Project structure + Docker (Postgres, Redis, MinIO running)
- ✅ STEP-02: Backend auth working (register, login, `/auth/me`)
- ✅ STEP-03: Frontend login/register UI + Zustand auth working
- ✅ STEP-04: File upload API + MinIO S3 storage + Dataset DB models & repository working

---

## 🎯 Goal
Allow logged-in users to upload Excel (`.xlsx`) and CSV (`.csv`) files.

After this step:
1. `POST /datasets/upload` accepts a file, saves to MinIO, creates a DB record
2. `GET /datasets` returns the user's uploaded datasets
3. `GET /datasets/{id}` returns details for one dataset

The file is stored safely in MinIO. The ingestion (converting to Parquet/DuckDB) happens in **STEP-05**.
This step only covers storing the raw file.

---

## 📐 Design (OOP / SOLID)

### Open/Closed Principle — Storage abstraction

We create a `StorageService` interface so storage can be swapped later (MinIO → AWS S3 → GCS):

```
StorageService (abstract interface)
       ↓
MinIOStorageService (concrete implementation)
       ↓ (future)
S3StorageService
GCSStorageService
```

The Dataset service never knows WHERE the file is stored — it only calls `storage.upload(file)`.

### Class design

```
Dataset (models/dataset.py)
  ├── id, user_id, name, status
  ├── original_filename, file_key (MinIO path)
  └── size_bytes, created_at

DatasetRepository (repositories/dataset_repo.py)
  ├── create(user_id, name, ...) → Dataset
  ├── get_by_user(user_id) → List[Dataset]
  └── get_by_id(id) → Dataset | None

StorageService (services/storage_service.py)  ← abstract base
MinIOStorageService (services/storage_service.py)
  ├── upload(file, key) → str (URL/key)
  └── get_url(key) → str

DatasetService (services/dataset_service.py)
  └── upload_file(user_id, file) → Dataset
```

---

## 📁 Files to Create / Modify

```
backend/
├── app/
│   ├── models/
│   │   └── dataset.py          ← NEW
│   ├── schemas/
│   │   └── dataset.py          ← NEW
│   ├── repositories/
│   │   └── dataset_repo.py     ← NEW
│   ├── services/
│   │   ├── storage_service.py  ← NEW
│   │   └── dataset_service.py  ← NEW
│   ├── api/
│   │   └── datasets.py         ← NEW
│   └── main.py                 ← UPDATED (add datasets router)
```

---

## 🔨 Implementation

### Step 4.1 — Update `requirements.txt`

Add:
```
minio==7.2.8
python-multipart==0.0.9
aiofiles==24.1.0
```

---

### Step 4.2 — Dataset model `models/dataset.py`

```python
import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, Integer, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base
import enum

class DatasetStatus(str, enum.Enum):
    UPLOADED = "uploaded"       # raw file saved to MinIO
    PROCESSING = "processing"   # being converted to Parquet
    READY = "ready"             # Parquet ready, DuckDB can query it
    ERROR = "error"             # something went wrong

class Dataset(Base):
    """
    Represents a user's uploaded data source.
    Each dataset is owned by one user.
    Raw file lives in MinIO; Parquet files are created in STEP-05.
    """
    __tablename__ = "datasets"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(String, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(500), nullable=False)
    file_key: Mapped[str] = mapped_column(String(1000), nullable=False)  # MinIO object key
    file_type: Mapped[str] = mapped_column(String(50), nullable=False)   # "xlsx" or "csv"
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(
        SAEnum(DatasetStatus), default=DatasetStatus.UPLOADED
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
```

---

### Step 4.3 — Pydantic schemas `schemas/dataset.py`

```python
from pydantic import BaseModel
from datetime import datetime

class DatasetResponse(BaseModel):
    """What the API returns for a dataset."""
    id: str
    name: str
    original_filename: str
    file_type: str
    size_bytes: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
```

---

### Step 4.4 — Dataset repository `repositories/dataset_repo.py`

```python
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.dataset import Dataset, DatasetStatus

class DatasetRepository:
    """Database operations for datasets. No business logic here."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(
        self, user_id: str, name: str, original_filename: str,
        file_key: str, file_type: str, size_bytes: int
    ) -> Dataset:
        dataset = Dataset(
            user_id=user_id,
            name=name,
            original_filename=original_filename,
            file_key=file_key,
            file_type=file_type,
            size_bytes=size_bytes,
            status=DatasetStatus.UPLOADED,
        )
        self.db.add(dataset)
        await self.db.commit()
        await self.db.refresh(dataset)
        return dataset

    async def get_by_user(self, user_id: str) -> list[Dataset]:
        result = await self.db.execute(
            select(Dataset).where(Dataset.user_id == user_id).order_by(Dataset.created_at.desc())
        )
        return list(result.scalars().all())

    async def get_by_id(self, dataset_id: str, user_id: str) -> Dataset | None:
        result = await self.db.execute(
            select(Dataset).where(
                Dataset.id == dataset_id,
                Dataset.user_id == user_id   # ← security: user can only see their own
            )
        )
        return result.scalar_one_or_none()

    async def update_status(self, dataset_id: str, status: DatasetStatus) -> None:
        dataset = await self.db.get(Dataset, dataset_id)
        if dataset:
            dataset.status = status
            await self.db.commit()
```

---

### Step 4.5 — Storage service `services/storage_service.py`

```python
from abc import ABC, abstractmethod
from minio import Minio
from app.config import settings
import io

class StorageService(ABC):
    """
    Abstract interface for file storage.
    Swap out MinIO for S3 by creating a new class — no other code changes.
    """

    @abstractmethod
    async def upload(self, file_bytes: bytes, key: str, content_type: str) -> str:
        """Upload a file and return the storage key."""
        pass

    @abstractmethod
    def get_url(self, key: str) -> str:
        """Get a URL to download the file."""
        pass


class MinIOStorageService(StorageService):
    """Concrete implementation using MinIO (S3-compatible)."""

    def __init__(self):
        self.client = Minio(
            settings.MINIO_ENDPOINT,
            access_key=settings.MINIO_ACCESS_KEY,
            secret_key=settings.MINIO_SECRET_KEY,
            secure=settings.MINIO_SECURE,
        )
        self._ensure_bucket()

    def _ensure_bucket(self):
        """Create the bucket if it doesn't exist."""
        if not self.client.bucket_exists(settings.MINIO_BUCKET):
            self.client.make_bucket(settings.MINIO_BUCKET)

    async def upload(self, file_bytes: bytes, key: str, content_type: str) -> str:
        self.client.put_object(
            bucket_name=settings.MINIO_BUCKET,
            object_name=key,
            data=io.BytesIO(file_bytes),
            length=len(file_bytes),
            content_type=content_type,
        )
        return key

    def get_url(self, key: str) -> str:
        """Returns a presigned URL valid for 1 hour."""
        from datetime import timedelta
        url = self.client.presigned_get_object(
            settings.MINIO_BUCKET, key, expires=timedelta(hours=1)
        )
        return url


# Shared singleton instance
storage_service = MinIOStorageService()
```

---

### Step 4.6 — Dataset service `services/dataset_service.py`

```python
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.dataset_repo import DatasetRepository
from app.services.storage_service import storage_service
from app.models.dataset import Dataset

ALLOWED_TYPES = {
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "text/csv": "csv",
    "application/csv": "csv",
}

class DatasetService:
    """
    Business logic for dataset management.
    Validates file types, uploads to storage, saves metadata to DB.
    """

    def __init__(self, db: AsyncSession):
        self.repo = DatasetRepository(db)

    async def upload_file(
        self, user_id: str, filename: str, content_type: str, file_bytes: bytes
    ) -> Dataset:
        # 1. Validate file type
        file_type = ALLOWED_TYPES.get(content_type)
        if not file_type:
            raise ValueError(f"File type not supported. Upload .xlsx or .csv files only.")

        # 2. Build a unique storage key
        unique_id = str(uuid.uuid4())
        key = f"users/{user_id}/raw/{unique_id}/{filename}"

        # 3. Upload to MinIO
        await storage_service.upload(file_bytes, key, content_type)

        # 4. Save dataset record to PostgreSQL
        name = filename.rsplit(".", 1)[0]  # use filename without extension as dataset name
        dataset = await self.repo.create(
            user_id=user_id,
            name=name,
            original_filename=filename,
            file_key=key,
            file_type=file_type,
            size_bytes=len(file_bytes),
        )
        return dataset

    async def list_datasets(self, user_id: str) -> list[Dataset]:
        return await self.repo.get_by_user(user_id)

    async def get_dataset(self, dataset_id: str, user_id: str) -> Dataset:
        dataset = await self.repo.get_by_id(dataset_id, user_id)
        if not dataset:
            raise ValueError("Dataset not found")
        return dataset
```

---

### Step 4.7 — Dataset routes `api/datasets.py`

```python
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.api.auth import get_current_user_dep
from app.services.dataset_service import DatasetService
from app.schemas.dataset import DatasetResponse

router = APIRouter(prefix="/datasets", tags=["Datasets"])

MAX_FILE_SIZE = 100 * 1024 * 1024  # 100 MB limit for now

@router.post("/upload", response_model=DatasetResponse, status_code=201)
async def upload_dataset(
    file: UploadFile = File(...),
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Upload an Excel or CSV file."""
    # Read file into memory
    file_bytes = await file.read()

    # Check file size
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large. Max 100MB.")

    try:
        service = DatasetService(db)
        dataset = await service.upload_file(
            user_id=user.id,
            filename=file.filename or "upload",
            content_type=file.content_type or "",
            file_bytes=file_bytes,
        )
        return dataset
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("", response_model=list[DatasetResponse])
async def list_datasets(
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Return all datasets belonging to the current user."""
    service = DatasetService(db)
    return await service.list_datasets(user.id)


@router.get("/{dataset_id}", response_model=DatasetResponse)
async def get_dataset(
    dataset_id: str,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Return one dataset (must belong to the current user)."""
    try:
        service = DatasetService(db)
        return await service.get_dataset(dataset_id, user.id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
```

---

### Step 4.8 — Register router in `main.py`

```python
from app.api.datasets import router as datasets_router
app.include_router(datasets_router)
```

---

### Step 4.9 — Run Alembic migration

```bash
alembic revision --autogenerate -m "add datasets table"
alembic upgrade head
```

---

## ✔️ Verification

```bash
# 1. Login and get token
TOKEN=$(curl -s -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@askit.com","password":"test1234"}' | python -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# 2. Upload a CSV file
curl -X POST http://localhost:8000/datasets/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/sample.csv"

# Expected: {"id":"...","name":"sample","status":"uploaded",...}

# 3. List datasets
curl http://localhost:8000/datasets \
  -H "Authorization: Bearer $TOKEN"

# Expected: [{"id":"...","name":"sample",...}]
```

| Check | Expected |
|---|---|
| Upload CSV | Returns dataset with `status: "uploaded"` |
| Upload XLSX | Returns dataset with `status: "uploaded"` |
| Upload PDF | Returns `400 File type not supported` |
| Upload > 100MB | Returns `413 File too large` |
| List datasets | Returns only this user's files |
| MinIO console at `:9001` | File visible under `askit-files/users/{id}/raw/` |

---

## 📝 Notes
- `file_key` in the DB is the MinIO path. We never store the URL directly (URLs expire; keys don't).
- The `DatasetStatus.UPLOADED` status means "raw file is saved but not yet processed."
- In STEP-05, an ingestion job will change the status to `PROCESSING → READY`.
- The `StorageService` abstraction (ABC) is important: when you add AWS S3, only create a new class — don't change `DatasetService`.
