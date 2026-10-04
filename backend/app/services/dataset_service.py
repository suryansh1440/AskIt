import logging
import uuid
from pathlib import Path
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.dataset_repo import DatasetRepository
from app.services.storage_service import storage_service
from app.models.dataset import Dataset, DatasetStatus

logger = logging.getLogger("askit.services.dataset")

ALLOWED_EXTENSIONS = {
    ".xlsx": "xlsx",
    ".xls": "xls",
    ".csv": "csv",
}

ALLOWED_MIME_TYPES = {
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "application/vnd.ms-excel": "xls",
    "text/csv": "csv",
    "application/csv": "csv",
    "text/plain": "csv",
    "application/octet-stream": None,  # Will fallback to file extension
}


class DatasetService:
    """
    Encapsulates all business rules for dataset lifecycle and storage.
    Decoupled from HTTP frameworks and specific database implementations.
    """

    def __init__(self, db: AsyncSession):
        self.repo = DatasetRepository(db)

    async def upload_file(
        self,
        user_id: str,
        filename: str,
        content_type: str,
        file_bytes: bytes,
    ) -> Dataset:
        # 1. Determine and validate file format
        ext = Path(filename).suffix.lower()
        file_type = ALLOWED_EXTENSIONS.get(ext)

        if not file_type and content_type in ALLOWED_MIME_TYPES:
            file_type = ALLOWED_MIME_TYPES[content_type]

        if not file_type:
            raise ValueError(
                f"Unsupported file format '{ext}'. Only Excel (.xlsx, .xls) and CSV (.csv) files are supported."
            )

        # 2. Generate a collision-free storage key
        unique_file_id = str(uuid.uuid4())
        sanitized_filename = filename.replace(" ", "_").replace("/", "_").replace("\\", "_")
        storage_key = f"users/{user_id}/raw/{unique_file_id}/{sanitized_filename}"

        # 3. Upload bytes to storage provider (MinIO / S3 / Local)
        await storage_service.upload(
            file_bytes=file_bytes,
            key=storage_key,
            content_type=content_type or "application/octet-stream",
        )

        # 4. Derive dataset display name
        dataset_name = Path(filename).stem

        # 5. Persist dataset record in PostgreSQL
        dataset = await self.repo.create(
            user_id=user_id,
            name=dataset_name,
            original_filename=filename,
            file_key=storage_key,
            file_type=file_type,
            size_bytes=len(file_bytes),
        )

        # 6. Fire background ingestion job (Celery → Parquet → DuckDB)
        try:
            from app.workers.ingestion import ingest_dataset
            ingest_dataset.delay(dataset.id)
        except Exception as e:
            logger.warning(f"Could not queue ingestion for dataset {dataset.id}: {e}")

        return dataset

    async def list_datasets(self, user_id: str) -> list[Dataset]:
        """List all datasets owned by a specific user."""
        return await self.repo.get_by_user(user_id)

    async def get_dataset(self, dataset_id: str, user_id: str) -> Dataset:
        """Fetch a specific dataset ensuring tenant isolation."""
        dataset = await self.repo.get_by_id(dataset_id, user_id)
        if not dataset:
            raise ValueError("Dataset not found or access denied.")
        return dataset

    async def delete_dataset(self, dataset_id: str, user_id: str) -> bool:
        """Delete dataset record, profile, and its corresponding storage object."""
        dataset = await self.repo.get_by_id(dataset_id, user_id)
        if not dataset:
            raise ValueError("Dataset not found or access denied.")

        await storage_service.delete(dataset.file_key)
        if dataset.parquet_key:
            await storage_service.delete(dataset.parquet_key)

        # Delete profile and semantic layer records if exist
        from app.models.dataset_profile import DatasetProfile
        from app.models.semantic_layer import DatasetSemanticLayer
        from sqlalchemy import delete

        await self.repo.db.execute(
            delete(DatasetProfile).where(DatasetProfile.dataset_id == dataset_id)
        )
        await self.repo.db.execute(
            delete(DatasetSemanticLayer).where(DatasetSemanticLayer.dataset_id == dataset_id)
        )

        return await self.repo.delete(dataset_id, user_id)

