from abc import ABC, abstractmethod
import io
import os
from pathlib import Path
from minio import Minio
from minio.error import S3Error
from app.config import settings


class StorageService(ABC):
    """
    Abstract interface for object/file storage (SOLID: Open/Closed & Dependency Inversion).
    Decouples application logic from specific storage providers (MinIO, AWS S3, Local, GCS).
    """

    @abstractmethod
    async def upload(self, file_bytes: bytes, key: str, content_type: str) -> str:
        """Upload raw file bytes to the storage provider and return the object key."""
        pass

    @abstractmethod
    def get_url(self, key: str) -> str:
        """Generate a presigned or direct download URL for the object key."""
        pass

    @abstractmethod
    async def download(self, key: str) -> bytes:
        """Download raw file bytes from storage."""
        pass

    @abstractmethod
    async def delete(self, key: str) -> bool:
        """Delete an object from storage."""
        pass


class MinIOStorageService(StorageService):
    """
    MinIO / S3-compatible concrete implementation of StorageService.
    """

    def __init__(self):
        self.client = Minio(
            settings.MINIO_ENDPOINT,
            access_key=settings.MINIO_ACCESS_KEY,
            secret_key=settings.MINIO_SECRET_KEY,
            secure=settings.MINIO_SECURE,
        )
        self._ensure_bucket()

    def _ensure_bucket(self):
        """Create storage bucket if it does not already exist."""
        try:
            if not self.client.bucket_exists(settings.MINIO_BUCKET):
                self.client.make_bucket(settings.MINIO_BUCKET)
        except Exception:
            pass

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
        """Generate a presigned GET URL valid for 1 hour."""
        from datetime import timedelta
        try:
            return self.client.presigned_get_object(
                settings.MINIO_BUCKET,
                key,
                expires=timedelta(hours=1),
            )
        except Exception:
            return f"/storage/{key}"

    async def download(self, key: str) -> bytes:
        response = self.client.get_object(settings.MINIO_BUCKET, key)
        try:
            return response.read()
        finally:
            response.close()
            response.release_conn()

    async def delete(self, key: str) -> bool:
        try:
            self.client.remove_object(settings.MINIO_BUCKET, key)
            return True
        except Exception:
            return False


class LocalStorageService(StorageService):
    """
    Local filesystem storage provider for lightweight dev/fallback environments.
    """

    def __init__(self, base_dir: str = "storage_data"):
        self.base_path = Path(base_dir)
        self.base_path.mkdir(parents=True, exist_ok=True)

    async def upload(self, file_bytes: bytes, key: str, content_type: str) -> str:
        target_path = self.base_path / key
        target_path.parent.mkdir(parents=True, exist_ok=True)
        target_path.write_bytes(file_bytes)
        return key

    def get_url(self, key: str) -> str:
        return f"/storage/{key}"

    async def download(self, key: str) -> bytes:
        target_path = self.base_path / key
        return target_path.read_bytes()

    async def delete(self, key: str) -> bool:
        target_path = self.base_path / key
        if target_path.exists():
            target_path.unlink()
            return True
        return False


def get_storage_service() -> StorageService:
    """Factory to instantiate the appropriate storage service provider."""
    try:
        service = MinIOStorageService()
        service.client.bucket_exists(settings.MINIO_BUCKET)
        return service
    except Exception:
        return LocalStorageService()


# Shared singleton instance
storage_service = get_storage_service()
