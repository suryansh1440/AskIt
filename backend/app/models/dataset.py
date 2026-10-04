import uuid
from datetime import datetime, timezone
import enum
from sqlalchemy import String, DateTime, Integer, func
from sqlalchemy import Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base


class DatasetStatus(str, enum.Enum):
    UPLOADED = "uploaded"      # Raw file saved to MinIO/S3
    PROCESSING = "processing"  # Being ingested / converted to Parquet
    READY = "ready"            # Parquet ready & registered for DuckDB queries
    ERROR = "error"            # Processing or validation failure


class Dataset(Base):
    """
    Represents an uploaded data source (Excel or CSV file).
    Owned by a single user. Raw file is stored in MinIO/S3.
    """
    __tablename__ = "datasets"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(String, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(500), nullable=False)
    file_key: Mapped[str] = mapped_column(String(1000), nullable=False)
    file_type: Mapped[str] = mapped_column(String(50), nullable=False)  # "xlsx", "xls", "csv"
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    parquet_key: Mapped[str | None] = mapped_column(String(1000), nullable=True)  # MinIO path to Parquet
    duckdb_table: Mapped[str | None] = mapped_column(String(255), nullable=True)  # DuckDB view name
    row_count: Mapped[int | None] = mapped_column(Integer, nullable=True)  # Number of rows after ingestion
    column_count: Mapped[int | None] = mapped_column(Integer, nullable=True)  # Number of columns
    status: Mapped[DatasetStatus] = mapped_column(
        SAEnum(DatasetStatus, native_enum=False, length=50),
        default=DatasetStatus.UPLOADED,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        server_default=func.now(),
        nullable=False,
    )
