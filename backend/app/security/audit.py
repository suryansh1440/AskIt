import logging
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.audit_log import AuditLog

logger = logging.getLogger("askit.security.audit")


class AuditLogger:
    """
    Records every query attempt to the immutable audit log table.
    Called regardless of whether the query succeeds, is rejected by SQLGuard/permissions,
    or fails during engine execution.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def log(
        self,
        user_id: str,
        question: Optional[str] = None,
        sql_query: Optional[str] = None,
        dataset_id: Optional[str] = None,
        source_id: Optional[str] = None,
        was_blocked: bool = False,
        block_reason: Optional[str] = None,
        rows_returned: Optional[int] = None,
        execution_ms: Optional[int] = None,
    ) -> Optional[AuditLog]:
        """
        Record a query audit entry.
        Guaranteed not to raise an unhandled exception so business logic can proceed.
        """
        try:
            entry = AuditLog(
                user_id=user_id,
                dataset_id=dataset_id,
                source_id=source_id,
                question=question,
                sql_query=sql_query,
                was_blocked=was_blocked,
                block_reason=block_reason,
                rows_returned=rows_returned,
                execution_ms=execution_ms,
            )
            self.db.add(entry)
            await self.db.commit()
            await self.db.refresh(entry)
            return entry
        except Exception as e:
            logger.error(f"Failed to record audit log: {str(e)}", exc_info=True)
            try:
                await self.db.rollback()
            except Exception:
                pass
            return None
