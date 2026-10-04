from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    conversation_id: str
    role: str
    content: str
    sql_query: Optional[str] = None
    result_json: Optional[str] = None
    chart_spec_json: Optional[str] = None
    error: Optional[str] = None
    created_at: datetime


class ConversationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    dataset_id: Optional[str] = None
    source_id: Optional[str] = None
    title: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    messages: List[MessageResponse] = []
    has_more: bool = False
    total_messages: int = 0


class ConversationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    dataset_id: Optional[str] = None
    source_id: Optional[str] = None
    title: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    message_count: int = 0

