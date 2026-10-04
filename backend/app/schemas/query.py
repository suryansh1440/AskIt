from pydantic import BaseModel, Field, model_validator
from typing import Optional, List, Dict, Any
from app.schemas.visualization import ChartSpec
from app.schemas.evidence import Evidence


class QueryRequest(BaseModel):
    dataset_id: Optional[str] = Field(None, description="Target dataset UUID (for spreadsheet/CSV files)")
    source_id: Optional[str] = Field(None, description="Target live data source UUID (for PostgreSQL/MySQL)")
    question: str = Field(..., min_length=1, description="Natural language question")
    conversation_id: Optional[str] = Field(
        None, description="Optional existing conversation ID to append message to"
    )

    @model_validator(mode="after")
    def check_target_specified(self):
        if not self.dataset_id and not self.source_id:
            raise ValueError("Either 'dataset_id' or 'source_id' must be provided.")
        return self



class StartQueryResponse(BaseModel):
    job_id: str
    conversation_id: str
    message: str


class QueryResponse(BaseModel):
    conversation_id: Optional[str] = None
    question: str
    plan: Optional[Dict[str, Any]] = None
    sql: Optional[str] = None
    rows: List[Dict[str, Any]] = []
    columns: List[str] = []
    row_count: int = 0
    analysis_summary: Optional[str] = None
    chart_spec: Optional[ChartSpec] = None
    evidence: Optional[Evidence] = None
    error: Optional[str] = None
