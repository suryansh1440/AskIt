from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict


class ColumnPermissionRequest(BaseModel):
    column_name: str
    is_restricted: bool
    restriction_reason: Optional[str] = None


class ColumnPermissionResponse(BaseModel):
    id: str
    user_id: str
    dataset_id: str
    column_name: str
    is_restricted: bool
    restriction_reason: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AuditLogResponse(BaseModel):
    id: str
    user_id: str
    dataset_id: Optional[str] = None
    source_id: Optional[str] = None
    question: Optional[str] = None
    sql_query: Optional[str] = None
    was_blocked: bool
    block_reason: Optional[str] = None
    rows_returned: Optional[int] = None
    execution_ms: Optional[int] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
