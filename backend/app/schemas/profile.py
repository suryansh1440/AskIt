from pydantic import BaseModel, Field


class ColumnProfile(BaseModel):
    """Statistical profile of a single column."""

    name: str = Field(..., description="Column header name")
    dtype: str = Field(..., description="Normalized data type (integer, float, date, boolean, string)")
    null_count: int = Field(..., description="Number of null or missing values")
    null_pct: float = Field(..., description="Percentage of null values (0.0 - 100.0)")
    unique_count: int = Field(..., description="Number of distinct values")
    min_value: str | None = Field(default=None, description="Minimum value formatted as string")
    max_value: str | None = Field(default=None, description="Maximum value formatted as string")
    top_values: list[str] = Field(default_factory=list, description="Top 5 most frequent values")
    is_likely_id: bool = Field(default=False, description="True if column appears to be a unique primary or foreign key")
    is_likely_date: bool = Field(default=False, description="True if column represents a timestamp or date")
    is_likely_numeric_metric: bool = Field(default=False, description="True if column is a quantifiable business metric")


class DataProfile(BaseModel):
    """Comprehensive data quality and structure profile of a dataset."""

    dataset_id: str = Field(..., description="Unique dataset UUID")
    row_count: int = Field(..., description="Total number of rows")
    column_count: int = Field(..., description="Total number of columns")
    duplicate_rows: int = Field(default=0, description="Total number of completely duplicated rows")
    columns: list[ColumnProfile] = Field(default_factory=list, description="List of individual column profiles")
    warnings: list[str] = Field(default_factory=list, description="Data health warnings and quality alerts")
