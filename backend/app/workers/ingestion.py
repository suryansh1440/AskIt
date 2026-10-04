import asyncio
import logging
from celery import Celery
from app.config import settings

logger = logging.getLogger(__name__)

# Celery app with Redis as broker and result backend
celery_app = Celery(
    "askit_workers",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

# Celery configuration
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    # Retry settings for transient failures
    task_acks_late=True,
    worker_prefetch_multiplier=1,
)


@celery_app.task(
    name="ingest_dataset",
    bind=True,
    max_retries=3,
    default_retry_delay=10,
)
def ingest_dataset(self, dataset_id: str):
    """
    Background task: convert raw uploaded file to Parquet + register in DuckDB.
    Called automatically after a file is uploaded in DatasetService.upload_file().

    Uses NullPool and engine.dispose() to cleanly create and tear down
    database connections within the task's asyncio event loop.
    """
    async def _run():
        from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
        from sqlalchemy.pool import NullPool
        from app.services.ingestion_service import IngestionService

        worker_engine = create_async_engine(
            settings.DATABASE_URL,
            poolclass=NullPool,
            echo=False,
        )
        worker_session_maker = async_sessionmaker(worker_engine, expire_on_commit=False)

        try:
            async with worker_session_maker() as db:
                service = IngestionService(db)
                await service.ingest(dataset_id)
        finally:
            await worker_engine.dispose()

    try:
        asyncio.run(_run())
    except Exception as exc:
        logger.error(f"Worker task error for dataset {dataset_id}: {exc}")
        raise self.retry(exc=exc)
