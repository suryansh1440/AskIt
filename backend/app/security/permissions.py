from typing import Set, Tuple, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import sqlglot
from sqlglot import exp
from app.models.column_permission import ColumnPermission


class PermissionChecker:
    """
    Checks if a generated SQL query accesses any restricted columns.
    Enforces column-level data governance and security rules.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_restricted_columns(self, dataset_id: str, user_id: str) -> Set[str]:
        """Return set of lower-cased column names that the user or admin has restricted."""
        result = await self.db.execute(
            select(ColumnPermission).where(
                ColumnPermission.dataset_id == dataset_id,
                ColumnPermission.user_id == user_id,
                ColumnPermission.is_restricted == True,
            )
        )
        return {row.column_name.lower().strip('"').strip("'") for row in result.scalars().all()}

    async def check_sql(
        self, sql: str, dataset_id: str, user_id: str
    ) -> Tuple[bool, str]:
        """
        Returns (is_allowed, reason).
        Checks if SQL references any restricted columns.
        """
        restricted = await self.get_restricted_columns(dataset_id, user_id)
        if not restricted:
            return True, "OK"

        try:
            tree = sqlglot.parse_one(sql.strip().rstrip(";"), read="duckdb")
        except Exception:
            try:
                tree = sqlglot.parse_one(sql.strip().rstrip(";"))
            except Exception:
                return True, "OK"  # SQLGuard handles syntax parsing errors

        if not tree:
            return True, "OK"

        # Check all column nodes in AST
        for col_node in tree.find_all(exp.Column):
            col_name = col_node.name.lower().strip('"').strip("'")
            if col_name in restricted:
                return False, f"Access denied: Column '{col_node.name}' is restricted."

        return True, "OK"

    async def set_column_restriction(
        self,
        user_id: str,
        dataset_id: str,
        column_name: str,
        is_restricted: bool,
        reason: Optional[str] = None,
    ) -> ColumnPermission:
        """Create or update restriction on a column."""
        result = await self.db.execute(
            select(ColumnPermission).where(
                ColumnPermission.dataset_id == dataset_id,
                ColumnPermission.user_id == user_id,
                ColumnPermission.column_name == column_name,
            )
        )
        perm = result.scalar_one_or_none()
        if perm:
            perm.is_restricted = is_restricted
            perm.restriction_reason = reason
        else:
            perm = ColumnPermission(
                user_id=user_id,
                dataset_id=dataset_id,
                column_name=column_name,
                is_restricted=is_restricted,
                restriction_reason=reason,
            )
            self.db.add(perm)

        await self.db.commit()
        await self.db.refresh(perm)
        return perm

    async def list_permissions(self, dataset_id: str, user_id: str) -> List[ColumnPermission]:
        """List all column permissions for a given dataset."""
        result = await self.db.execute(
            select(ColumnPermission).where(
                ColumnPermission.dataset_id == dataset_id,
                ColumnPermission.user_id == user_id,
            )
        )
        return list(result.scalars().all())
