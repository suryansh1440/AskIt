from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from app.models.dataset import Dataset, DatasetStatus


class DatasetRepository:
    """
    Handles raw database operations for the Dataset entity.
    Single Responsibility: Database access only.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(
        self,
        user_id: str,
        name: str,
        original_filename: str,
        file_key: str,
        file_type: str,
        size_bytes: int,
    ) -> Dataset:
        """Insert a new dataset row and return the ORM instance."""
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
        """Fetch all datasets owned by a specific user ordered by upload time."""
        result = await self.db.execute(
            select(Dataset)
            .where(Dataset.user_id == user_id)
            .order_by(Dataset.created_at.desc())
        )
        return list(result.scalars().all())

    async def get_by_id(self, dataset_id: str, user_id: str) -> Dataset | None:
        """Fetch a single dataset ensuring multi-tenant isolation by user_id."""
        result = await self.db.execute(
            select(Dataset).where(
                Dataset.id == dataset_id,
                Dataset.user_id == user_id,
            )
        )
        return result.scalar_one_or_none()

    async def update_status(self, dataset_id: str, status: DatasetStatus) -> None:
        """Update dataset lifecycle status."""
        dataset = await self.db.get(Dataset, dataset_id)
        if dataset:
            dataset.status = status
            await self.db.commit()

    async def update_parquet_key(self, dataset_id: str, parquet_key: str) -> None:
        """Store the Parquet storage key after ingestion."""
        dataset = await self.db.get(Dataset, dataset_id)
        if dataset:
            dataset.parquet_key = parquet_key
            dataset.duckdb_table = f"dataset_{dataset_id.replace('-', '_')}"
            await self.db.commit()

    async def update_ingestion_metadata(
        self, dataset_id: str, row_count: int, column_count: int
    ) -> None:
        """Store row/column counts discovered during ingestion."""
        dataset = await self.db.get(Dataset, dataset_id)
        if dataset:
            dataset.row_count = row_count
            dataset.column_count = column_count
            await self.db.commit()

    async def delete(self, dataset_id: str, user_id: str) -> bool:
        """Delete a dataset owned by user."""
        dataset = await self.get_by_id(dataset_id, user_id)
        if not dataset:
            return False
        await self.db.delete(dataset)
        await self.db.commit()
        return True
