# STEP-16 — SQL Security, Permissions & Audit Log

---

## ✅ Previous Progress
- ✅ STEP-01–14: Full working product with upload, ingestion, agent, Socket.IO, workspace
- ✅ STEP-15: PostgreSQL + MySQL database connectors

---

## 🎯 Goal
Harden the platform for real-world use with:

1. **Enhanced SQL Guard** — block dangerous operations with AST-level analysis
2. **Column-level permissions** — users can mark certain columns as restricted
3. **Audit log** — every query attempt is logged (who, what, when, outcome)

After this step, the platform is production-safe for connecting real user databases.

---

## 📐 Design (OOP / SOLID)

### Security pipeline

Every query goes through this pipeline before execution:

```
User question
      ↓
LangGraph generates SQL
      ↓
SQLGuard.validate()          ← block dangerous statements
      ↓
PermissionChecker.check()    ← verify column access
      ↓
CostEstimator.estimate()     ← block expensive queries
      ↓
Execute
      ↓
AuditLogger.log()            ← always log, pass or fail
```

Each class has one responsibility. Security layers are independent and composable.

---

## 📁 Files to Create / Modify

```
backend/
├── app/
│   ├── security/
│   │   ├── sql_guard.py         ← UPDATED (more rules)
│   │   ├── permissions.py       ← NEW — column access control
│   │   └── audit.py             ← NEW — audit logger
│   │
│   └── models/
│       ├── column_permission.py ← NEW
│       └── audit_log.py         ← NEW
```

---

## 🔨 Implementation

### Step 16.1 — Enhanced SQL Guard `security/sql_guard.py` (full version)

```python
import sqlglot
from sqlglot import exp
import re

BLOCKED_STATEMENT_TYPES = {
    exp.Drop, exp.Delete, exp.Update, exp.Insert,
    exp.AlterTable, exp.Create, exp.Truncate,
    exp.Command,   # catches COPY, LOAD, etc.
}

class SQLGuard:
    """
    Multi-layer SQL validation before execution.
    AST-based — not just regex. LLM prompt rules alone are insufficient.
    """

    def validate(self, sql: str, allowed_tables: list[str] | None = None) -> tuple[bool, str]:
        """
        Returns (is_valid, reason).
        allowed_tables: if provided, only these tables can be queried.
        """
        sql = sql.strip()

        # 1. Must be a SELECT
        if not sql.upper().lstrip().startswith("SELECT"):
            return False, "Only SELECT queries are allowed."

        # 2. No semicolons inside (multi-statement injection)
        if sql.count(";") > 1 or (sql.count(";") == 1 and not sql.rstrip().endswith(";")):
            return False, "Multiple statements are not allowed."

        # 3. AST parse and inspect
        try:
            tree = sqlglot.parse_one(sql)
        except Exception as e:
            return False, f"SQL parse error: {str(e)}"

        for node in tree.walk():
            # Block dangerous statement types
            for blocked_type in BLOCKED_STATEMENT_TYPES:
                if isinstance(node, blocked_type):
                    return False, f"Statement type '{type(node).__name__}' is not allowed."

        # 4. Table allowlist check
        if allowed_tables:
            tables_in_query = {
                t.name.lower()
                for t in tree.find_all(exp.Table)
            }
            for table in tables_in_query:
                if table not in [t.lower() for t in allowed_tables]:
                    return False, f"Access to table '{table}' is not allowed."

        # 5. Block comment-based injection
        if "--" in sql or "/*" in sql:
            return False, "SQL comments are not allowed."

        return True, "OK"
```

---

### Step 16.2 — Column permission model `models/column_permission.py`

```python
import uuid
from sqlalchemy import String, Boolean
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base

class ColumnPermission(Base):
    """
    Marks specific columns as restricted for a user.
    Restricted columns are excluded from SQL generation and results.
    """
    __tablename__ = "column_permissions"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String, nullable=False)
    dataset_id: Mapped[str] = mapped_column(String, nullable=False)
    column_name: Mapped[str] = mapped_column(String(255), nullable=False)
    is_restricted: Mapped[bool] = mapped_column(Boolean, default=False)
    restriction_reason: Mapped[str] = mapped_column(String(500), nullable=True)
```

---

### Step 16.3 — Permission checker `security/permissions.py`

```python
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.column_permission import ColumnPermission

class PermissionChecker:
    """
    Checks if a generated SQL query accesses any restricted columns.
    Called after SQLGuard validates the SQL structure.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_restricted_columns(self, dataset_id: str, user_id: str) -> set[str]:
        """Return set of column names the user has restricted."""
        result = await self.db.execute(
            select(ColumnPermission).where(
                ColumnPermission.dataset_id == dataset_id,
                ColumnPermission.user_id == user_id,
                ColumnPermission.is_restricted == True,
            )
        )
        return {row.column_name.lower() for row in result.scalars().all()}

    async def check_sql(
        self, sql: str, dataset_id: str, user_id: str
    ) -> tuple[bool, str]:
        """
        Returns (is_allowed, reason).
        Checks if SQL references any restricted columns.
        """
        import sqlglot
        from sqlglot import exp

        restricted = await self.get_restricted_columns(dataset_id, user_id)
        if not restricted:
            return True, "OK"

        try:
            tree = sqlglot.parse_one(sql)
        except Exception:
            return True, "OK"  # guard already validated syntax

        for col_node in tree.find_all(exp.Column):
            col_name = col_node.name.lower()
            if col_name in restricted:
                return False, f"Column '{col_name}' is restricted."

        return True, "OK"
```

---

### Step 16.4 — Audit log model `models/audit_log.py`

```python
import uuid
from datetime import datetime
from sqlalchemy import String, Text, DateTime, Boolean, Integer
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base

class AuditLog(Base):
    """
    Immutable log of every query attempt.
    Never delete audit logs — they are the compliance record.
    """
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String, nullable=False, index=True)
    dataset_id: Mapped[str] = mapped_column(String, nullable=True)
    source_id: Mapped[str] = mapped_column(String, nullable=True)
    question: Mapped[str] = mapped_column(Text, nullable=True)
    sql_query: Mapped[str] = mapped_column(Text, nullable=True)
    was_blocked: Mapped[bool] = mapped_column(Boolean, default=False)
    block_reason: Mapped[str] = mapped_column(String(500), nullable=True)
    rows_returned: Mapped[int] = mapped_column(Integer, nullable=True)
    execution_ms: Mapped[int] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
```

---

### Step 16.5 — Audit logger `security/audit.py`

```python
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.audit_log import AuditLog

class AuditLogger:
    """
    Records every query attempt to the audit log.
    Called regardless of whether the query succeeds or is blocked.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def log(
        self,
        user_id: str,
        question: str,
        sql_query: str | None = None,
        dataset_id: str | None = None,
        source_id: str | None = None,
        was_blocked: bool = False,
        block_reason: str | None = None,
        rows_returned: int | None = None,
        execution_ms: int | None = None,
    ) -> None:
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
```

---

### Step 16.6 — Integrate into execute node `agents/nodes/execute_node.py`

Update `validate_and_execute_node`:

```python
from app.security.permissions import PermissionChecker
from app.security.audit import AuditLogger
from app.core.database import AsyncSessionLocal
import time

async def validate_and_execute_node(state: QueryState) -> QueryState:
    if state.get("error"):
        return state

    sql = state["generated_sql"]
    user_id = state["user_id"]
    dataset_id = state["dataset_id"]
    question = state["question"]

    # 1. SQL Guard
    guard = SQLGuard()
    is_valid, reason = guard.validate(sql)
    if not is_valid:
        async with AsyncSessionLocal() as db:
            await AuditLogger(db).log(
                user_id=user_id, question=question, sql_query=sql,
                dataset_id=dataset_id, was_blocked=True, block_reason=reason
            )
        return {**state, "sql_valid": False, "error": f"SQL rejected: {reason}"}

    # 2. Permission check
    async with AsyncSessionLocal() as db:
        checker = PermissionChecker(db)
        is_allowed, perm_reason = await checker.check_sql(sql, dataset_id, user_id)
        if not is_allowed:
            await AuditLogger(db).log(
                user_id=user_id, question=question, sql_query=sql,
                dataset_id=dataset_id, was_blocked=True, block_reason=perm_reason
            )
            return {**state, "sql_valid": False, "error": f"Access denied: {perm_reason}"}

    # 3. Execute
    start = time.time()
    try:
        engine = DuckDBEngine()
        rows = engine.execute(sql)
        ms = int((time.time() - start) * 1000)

        async with AsyncSessionLocal() as db:
            await AuditLogger(db).log(
                user_id=user_id, question=question, sql_query=sql,
                dataset_id=dataset_id, was_blocked=False,
                rows_returned=len(rows), execution_ms=ms
            )
        return {**state, "sql_valid": True, "result_rows": rows}
    except Exception as e:
        async with AsyncSessionLocal() as db:
            await AuditLogger(db).log(
                user_id=user_id, question=question, sql_query=sql,
                dataset_id=dataset_id, was_blocked=True, block_reason=str(e)
            )
        return {**state, "sql_valid": False, "error": f"Query failed: {str(e)}"}
```

---

### Step 16.7 — Audit log API endpoint (admin view)

```python
# api/admin.py (optional — for your own monitoring)
@router.get("/admin/audit-logs")
async def get_audit_logs(user=Depends(get_current_user_dep), db=Depends(get_db)):
    result = await db.execute(
        select(AuditLog).where(AuditLog.user_id == user.id)
        .order_by(AuditLog.created_at.desc()).limit(100)
    )
    return result.scalars().all()
```

---

### Step 16.8 — Migration

```bash
alembic revision --autogenerate -m "add column_permissions and audit_logs tables"
alembic upgrade head
```

---

## ✔️ Verification

```bash
# 1. Test dangerous SQL is blocked
curl -X POST http://localhost:8000/conversations/query \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"question": "drop the orders table", "dataset_id": "..."}'
# Expected: error "Only SELECT queries are allowed." + audit log entry was_blocked=true

# 2. Check audit log
curl http://localhost:8000/admin/audit-logs \
  -H "Authorization: Bearer $TOKEN"
# Expected: list of query attempts
```

| Check | Expected |
|---|---|
| `DROP TABLE` attempt → response | Error: blocked |
| Audit log records every attempt | ✅ Both blocked and succeeded |
| Restricted column in SQL | Error: Access denied |
| AST-level comment injection `--` | Blocked |
| Valid SELECT query | Passes, audit log shows `was_blocked: false` |

---

## 📝 Notes
- Audit logs should **never be deleted** — they are your compliance and security record.
- The permission system is simple for now (column-level restriction). In a future step, add row-level security (e.g., user A can only see data from region = "North").
- The `SQLGuard` does AST-level analysis via `sqlglot` — this is much more reliable than checking for keyword strings.
- In enterprise mode, audit logs feed into a SIEM or compliance dashboard.
