from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict, Field
from app.models.data_source import DataSourceType, DataSourceStatus


class ConnectDataSourceRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255, description="Friendly display name for the data source")
    source_type: DataSourceType = Field(..., description="Database engine type: postgresql | mysql")
    host: str = Field(..., min_length=1, max_length=500, description="Database server hostname or IP")
    port: int = Field(..., ge=1, le=65535, description="Database server port")
    database: str = Field(..., min_length=1, max_length=255, description="Target database name")
    username: str = Field(..., min_length=1, max_length=255, description="Database user name")
    password: str = Field(..., min_length=1, description="Database password (will be encrypted)")


class TestConnectionRequest(BaseModel):
    source_type: DataSourceType
    host: str
    port: int
    database: str
    username: str
    password: str


class DataSourceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    user_id: str
    name: str
    source_type: str
    host: str
    port: int
    database_name: str
    username: str
    status: str
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class SchemaColumn(BaseModel):
    table_name: str
    column_name: str
    data_type: str


class DataSourceSchemaResponse(BaseModel):
    model_config = ConfigDict(populate_by_name=True, protected_namespaces=())

    source_id: str
    source_name: str
    database_name: str
    tables: List[Dict[str, Any]] = Field(..., alias="schema", serialization_alias="schema")
