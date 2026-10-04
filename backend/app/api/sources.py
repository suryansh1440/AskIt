from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.api.auth import get_current_user_dep
from app.models.user import User
from app.schemas.data_source import (
    ConnectDataSourceRequest,
    TestConnectionRequest,
    DataSourceResponse,
    DataSourceSchemaResponse,
)
from app.services.data_source_service import DataSourceService

router = APIRouter(prefix="/sources", tags=["Data Sources"])


@router.post("/connect", response_model=DataSourceResponse, status_code=status.HTTP_201_CREATED)
async def connect_database(
    body: ConnectDataSourceRequest,
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    Connect an external live database (PostgreSQL or MySQL).
    Tests connection credentials before saving; stores password encrypted with AES-256 Fernet.
    """
    try:
        service = DataSourceService(db)
        source = await service.connect(
            user_id=current_user.id,
            name=body.name,
            source_type=body.source_type,
            host=body.host,
            port=body.port,
            database=body.database,
            username=body.username,
            password=body.password,
        )
        return source
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to connect data source: {str(e)}",
        )


@router.post("/test")
async def test_database_connection(
    body: TestConnectionRequest,
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    Test database connection credentials without saving.
    """
    service = DataSourceService(db)
    is_ok, err = await service.test_credentials(
        source_type=body.source_type,
        host=body.host,
        port=body.port,
        database=body.database,
        username=body.username,
        password=body.password,
    )
    return {
        "success": is_ok,
        "error": err,
        "message": "Connection successful" if is_ok else f"Connection failed: {err}",
    }


@router.get("", response_model=List[DataSourceResponse])
async def list_data_sources(
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    List all connected live data sources for the authenticated user.
    """
    service = DataSourceService(db)
    return await service.list_sources(current_user.id)


@router.get("/{source_id}", response_model=DataSourceResponse)
async def get_data_source(
    source_id: str,
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    Get details of a specific live data source.
    """
    service = DataSourceService(db)
    source = await service.get_source(source_id, current_user.id)
    if not source:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Data source not found",
        )
    return source


@router.get("/{source_id}/schema", response_model=DataSourceSchemaResponse)
async def get_data_source_schema(
    source_id: str,
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    Introspect database schema and return all user tables and columns.
    """
    service = DataSourceService(db)
    source = await service.get_source(source_id, current_user.id)
    if not source:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Data source not found",
        )
    try:
        schema = await service.get_schema(source_id, current_user.id)
        return DataSourceSchemaResponse(
            source_id=source.id,
            source_name=source.name,
            database_name=source.database_name,
            tables=schema,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Schema introspection failed: {str(e)}",
        )


@router.delete("/{source_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_data_source(
    source_id: str,
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    Delete a connected data source.
    """
    service = DataSourceService(db)
    deleted = await service.delete_source(source_id, current_user.id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Data source not found",
        )
    return None
