from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class DatasetResponse(BaseModel):
    """Public dataset metadata shape."""
    model_config = ConfigDict(from_attributes=True)

    id: str = Field(..., description="Unique dataset UUID", examples=["d1e2f3a4-b5c6-7d8e-9f0a-1b2c3d4e5f6a"])
    name: str = Field(..., description="Dataset display name", examples=["Q4_Financial_Report"])
    original_filename: str = Field(..., description="Original uploaded filename", examples=["financial_report.xlsx"])
    file_type: str = Field(..., description="Normalized file format (xlsx, xls, csv)", examples=["xlsx"])
    size_bytes: int = Field(..., description="File size in bytes", examples=[1048576])
    status: str = Field(..., description="Ingestion lifecycle status", examples=["uploaded"])
    row_count: int | None = Field(default=None, description="Number of data rows (available after ingestion)")
    column_count: int | None = Field(default=None, description="Number of columns (available after ingestion)")
    created_at: datetime = Field(..., description="Upload timestamp")


class DatasetDetailResponse(DatasetResponse):
    """Detailed dataset shape including storage location / presigned access."""
    file_key: str = Field(..., description="Storage object key")
    download_url: str | None = Field(default=None, description="Temporary presigned download URL")
