import io
import tempfile
import os
import logging
from pathlib import Path
from sqlalchemy.ext.asyncio import AsyncSession
from app.connectors import get_connector
from app.services.storage_service import storage_service
from app.repositories.dataset_repo import DatasetRepository
from app.models.dataset import Dataset, DatasetStatus
from app.engines.duckdb_engine import DuckDBEngine

logger = logging.getLogger(__name__)


class IngestionService:
    """
    Orchestrates the full ingestion pipeline:
    raw file → Polars DataFrame → Parquet → DuckDB

    This is the core data processing service. It:
    1. Downloads the raw file from MinIO/S3
    2. Uses the correct connector to read it into a Polars DataFrame
    3. Converts to Parquet and uploads back to MinIO/S3
    4. Registers the Parquet file as a DuckDB view for SQL queries
    5. Updates the dataset status throughout the lifecycle
    """

    def __init__(self, db: AsyncSession):
        self.repo = DatasetRepository(db)
        self.duckdb = DuckDBEngine()

    async def ingest(self, dataset_id: str) -> None:
        """
        Main entry point for ingestion.
        Called by the Celery worker after file upload.
        Fetches the dataset from DB, then delegates to ingest_from_dataset().
        """
        from sqlalchemy import select
        from app.models.dataset import Dataset

        result = await self.repo.db.execute(
            select(Dataset).where(Dataset.id == dataset_id)
        )
        dataset = result.scalar_one_or_none()
        if not dataset:
            logger.error(f"Dataset {dataset_id} not found for ingestion")
            return

        await self.ingest_from_dataset(dataset)

    async def ingest_from_dataset(self, dataset: Dataset) -> None:
        """
        Run the full ingestion pipeline for a given Dataset ORM instance.
        """
        dataset_id = dataset.id
        logger.info(f"Ingesting dataset {dataset_id}: '{dataset.original_filename}'")

        # Mark as processing
        await self.repo.update_status(dataset_id, DatasetStatus.PROCESSING)

        try:
            # 1. Download raw file from MinIO/S3
            raw_bytes = await storage_service.download(dataset.file_key)

            # 2. Read with the appropriate connector (Excel or CSV)
            connector = get_connector(dataset.file_type)
            df = connector.read(raw_bytes)

            # 3. Convert to Parquet bytes
            parquet_buf = io.BytesIO()
            df.write_parquet(parquet_buf)
            parquet_bytes = parquet_buf.getvalue()

            # 4. Upload Parquet to MinIO/S3
            parquet_key = (
                dataset.file_key
                .replace("/raw/", "/parquet/")
                .rsplit(".", 1)[0] + ".parquet"
            )
            await storage_service.upload(parquet_bytes, parquet_key, "application/octet-stream")

            # 5. Register in DuckDB via persistent local parquet cache
            table_name = f"dataset_{dataset_id.replace('-', '_')}"
            local_parquet_dir = Path("data/parquet")
            local_parquet_dir.mkdir(parents=True, exist_ok=True)
            local_parquet_path = local_parquet_dir / f"{table_name}.parquet"
            with open(local_parquet_path, "wb") as f:
                f.write(parquet_bytes)

            self.duckdb.register_parquet(table_name, str(local_parquet_path))

            # 6. Profile data and persist structured data profile
            from app.analysis.profiler import DataProfiler
            from app.models.dataset_profile import DatasetProfile
            from app.services.semantic_layer_service import SemanticLayerService
            from sqlalchemy import select

            profiler = DataProfiler()
            profile = profiler.profile(dataset_id, df)

            profile_result = await self.repo.db.execute(
                select(DatasetProfile).where(DatasetProfile.dataset_id == dataset_id)
            )
            existing_profile = profile_result.scalar_one_or_none()
            if existing_profile:
                existing_profile.profile_json = profile.model_dump_json()
            else:
                db_profile = DatasetProfile(
                    dataset_id=dataset_id,
                    profile_json=profile.model_dump_json(),
                )
                self.repo.db.add(db_profile)

            # 7. Auto-generate and persist semantic layer business definitions
            semantic_service = SemanticLayerService(self.repo.db)
            await semantic_service.generate_and_save(profile)

            # 8. Update dataset with parquet key, metadata, and mark as ready
            await self.repo.update_parquet_key(dataset_id, parquet_key)
            await self.repo.update_ingestion_metadata(dataset_id, df.height, df.width)
            await self.repo.update_status(dataset_id, DatasetStatus.READY)
            await self.repo.db.commit()
            logger.info(f"Dataset {dataset_id} ready ({df.height:,} rows × {df.width} cols, profiled & semantics ready)")

        except Exception as e:
            logger.error(f"Ingestion failed for {dataset_id}: {e}")
            await self.repo.update_status(dataset_id, DatasetStatus.ERROR)
            raise
