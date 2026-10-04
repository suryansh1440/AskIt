from datetime import datetime
from pydantic import BaseModel, Field
from typing import Literal, Optional, List

ConfidenceLevel = Literal["verified", "warning", "unverified"]


class MetricDefinition(BaseModel):
    """How a specific quantitative metric in the query was computed."""
    label: str = Field(..., description="Human-readable metric label (e.g. Total Revenue)")
    formula: str = Field(..., description="SQL formula / aggregation (e.g. SUM(total_amount))")
    column: str = Field(..., description="Underlying column name (e.g. total_amount)")


class Evidence(BaseModel):
    """
    Full audit trail and provenance record for an AI-generated answer.
    Provides complete transparency into what data was used, how it was queried,
    and the confidence/quality assessment.
    """
    source_name: str = Field(..., description="Original file or table name (e.g. sales_2024.xlsx)")
    source_type: str = Field(..., description="Source format: excel_file, csv_file, postgresql, etc.")
    dataset_id: str = Field(..., description="Dataset UUID")
    table_name: str = Field(..., description="Engine table/view name (e.g. dataset_abc)")
    sql_query: str = Field(..., description="Exact SQL query that was executed")
    metric_definitions: List[MetricDefinition] = Field(default_factory=list, description="List of metrics used and formulas")
    rows_scanned: int = Field(0, description="Estimated/approximate rows scanned")
    rows_returned: int = Field(0, description="Total rows in query result")
    data_uploaded_at: Optional[datetime] = Field(None, description="Timestamp when source data was uploaded/ingested")
    confidence: ConfidenceLevel = Field("verified", description="Confidence status: verified, warning, unverified")
    warnings: List[str] = Field(default_factory=list, description="Data quality or execution warnings")
