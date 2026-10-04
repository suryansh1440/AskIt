from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.api.auth import get_current_user_dep
from app.models.user import User
from app.models.audit_log import AuditLog
from app.schemas.security import (
    AuditLogResponse,
    ColumnPermissionRequest,
    ColumnPermissionResponse,
)
from app.security.permissions import PermissionChecker

router = APIRouter(tags=["Security & Audit"])


@router.get("/admin/audit-logs", response_model=List[AuditLogResponse])
@router.get("/audit-logs", response_model=List[AuditLogResponse])
async def get_audit_logs(
    limit: int = Query(100, ge=1, le=500),
    dataset_id: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    Retrieve audit logs for the authenticated user (or dataset).
    Contains timestamps, queries executed, security blocks, rows returned, and latency.
    """
    query = (
        select(AuditLog)
        .where(AuditLog.user_id == current_user.id)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
    )
    if dataset_id:
        query = query.where(AuditLog.dataset_id == dataset_id)

    result = await db.execute(query)
    return result.scalars().all()


@router.get(
    "/datasets/{dataset_id}/permissions",
    response_model=List[ColumnPermissionResponse],
)
async def get_column_permissions(
    dataset_id: str,
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    List column permissions and restriction rules for a specific dataset.
    """
    checker = PermissionChecker(db)
    perms = await checker.list_permissions(dataset_id, current_user.id)
    return perms


@router.post(
    "/datasets/{dataset_id}/permissions",
    response_model=ColumnPermissionResponse,
    status_code=status.HTTP_200_OK,
)
async def set_column_permission(
    dataset_id: str,
    body: ColumnPermissionRequest,
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    Set or update restriction rule for a specific column in a dataset.
    Restricted columns cannot be accessed in natural language queries or SQL generation.
    """
    checker = PermissionChecker(db)
    perm = await checker.set_column_restriction(
        user_id=current_user.id,
        dataset_id=dataset_id,
        column_name=body.column_name,
        is_restricted=body.is_restricted,
        reason=body.restriction_reason,
    )
    return perm
