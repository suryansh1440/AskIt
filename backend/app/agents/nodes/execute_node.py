import logging
import datetime
import time
from decimal import Decimal
from typing import Any
from app.security.sql_guard import SQLGuard
from app.security.permissions import PermissionChecker
from app.security.audit import AuditLogger
from app.core.database import AsyncSessionLocal
from app.engines.duckdb_engine import DuckDBEngine, ensure_dataset_in_duckdb
from app.services.data_source_service import DataSourceService
from app.core.socket_manager import emit_progress

logger = logging.getLogger(__name__)
sql_guard = SQLGuard()


def _sanitize_row_value(val: Any) -> Any:
    """Convert DB types (Date, Timestamp, Time, Decimal, NaN, bytes) to standard JSON serializable types."""
    if val is None:
        return None
    if isinstance(val, datetime.datetime):
        # Excel time-only column artifact (epoch 1899-12-30 or 1899-12-31 or 1900-01-01)
        if val.year in (1899, 1900):
            return val.strftime("%H:%M:%S")
        return val.isoformat()
    if isinstance(val, datetime.date):
        return val.isoformat()
    if isinstance(val, datetime.time):
        return val.strftime("%H:%M:%S")
    if isinstance(val, Decimal):
        return float(val)
    if isinstance(val, bytes):
        return val.decode("utf-8", errors="replace")
    return val


async def validate_and_execute_node(state: dict) -> dict:
    """
    Node 3 (Safety Validation, Permission Enforcement & Execution):
    1. Validates SQL with SQLGuard AST security parser & table allowlist.
    2. Enforces column-level data restrictions with PermissionChecker.
    3. Executes query with millisecond timing on DuckDB or live PostgreSQL/MySQL database.
    4. Records immutable entry in AuditLog for compliance.
    """
    if state.get("error"):
        return state

    job_id = state.get("job_id")
    sql = state.get("generated_sql", "").strip()
    user_id = state.get("user_id")
    dataset_id = state.get("dataset_id")
    source_id = state.get("source_id")
    dialect = (state.get("dialect") or "duckdb").upper()
    question = state.get("question")
    table_name = state.get("table_name") or (f"dataset_{dataset_id.replace('-', '_')}" if dataset_id else "")

    engine_name = f"live {dialect}" if source_id else "DuckDB"
    await emit_progress(job_id, "execute", f"Validating SQL safety & executing against {engine_name}...")

    if not sql:
        if user_id:
            async with AsyncSessionLocal() as db:
                await AuditLogger(db).log(
                    user_id=user_id,
                    dataset_id=dataset_id,
                    source_id=source_id,
                    question=question,
                    was_blocked=True,
                    block_reason="No SQL query generated",
                )
        return {
            **state,
            "sql_valid": False,
            "sql_error": "No SQL query generated.",
            "error": "No SQL query generated.",
        }

    # 1. Hard Security Validation via SQLGuard (AST analysis + table allowlist)
    allowed_tables = state.get("allowed_tables") or ([table_name] if table_name else None)
    is_valid, reason = sql_guard.validate(sql, allowed_tables=allowed_tables)
    if not is_valid:
        logger.warning(f"SQL Guard blocked query: {sql} | Reason: {reason}")
        if user_id:
            async with AsyncSessionLocal() as db:
                await AuditLogger(db).log(
                    user_id=user_id,
                    dataset_id=dataset_id,
                    source_id=source_id,
                    question=question,
                    sql_query=sql,
                    was_blocked=True,
                    block_reason=reason,
                )
        return {
            **state,
            "sql_valid": False,
            "sql_error": reason,
            "error": f"Security Guard blocked query: {reason}",
        }


    # 2. Column-Level Permission Check
    if user_id and dataset_id:
        async with AsyncSessionLocal() as db:
            checker = PermissionChecker(db)
            is_allowed, perm_reason = await checker.check_sql(sql, dataset_id, user_id)
            if not is_allowed:
                logger.warning(f"Permission denied for query: {sql} | Reason: {perm_reason}")
                await AuditLogger(db).log(
                    user_id=user_id,
                    dataset_id=dataset_id,
                    question=question,
                    sql_query=sql,
                    was_blocked=True,
                    block_reason=perm_reason,
                )
                return {
                    **state,
                    "sql_valid": False,
                    "sql_error": perm_reason,
                    "error": f"Access Denied: {perm_reason}",
                }

    # 3. Execution (Live Database vs DuckDB) with timing
    start_time = time.time()
    try:
        if source_id:
            async with AsyncSessionLocal() as db:
                ds_service = DataSourceService(db)
                raw_rows = await ds_service.execute_query(source_id, user_id, sql)
        else:
            if dataset_id and table_name:
                await ensure_dataset_in_duckdb(dataset_id, table_name)
            engine = DuckDBEngine()
            raw_rows = engine.execute(sql)

        execution_ms = int((time.time() - start_time) * 1000)

        # Sanitize and extract columns
        sanitized_rows = []
        col_names = []

        if raw_rows:
            col_names = list(raw_rows[0].keys())
            for row in raw_rows:
                sanitized_row = {k: _sanitize_row_value(v) for k, v in row.items()}
                sanitized_rows.append(sanitized_row)

        # 4. Record successful audit log
        if user_id:
            async with AsyncSessionLocal() as db:
                await AuditLogger(db).log(
                    user_id=user_id,
                    dataset_id=dataset_id,
                    source_id=source_id,
                    question=question,
                    sql_query=sql,
                    was_blocked=False,
                    rows_returned=len(sanitized_rows),
                    execution_ms=execution_ms,
                )

        await emit_progress(
            job_id,
            "execute",
            f"Query executed successfully ({len(sanitized_rows)} row(s) returned in {execution_ms}ms)",
            data={"row_count": len(sanitized_rows), "execution_ms": execution_ms},
        )

        return {
            **state,
            "sql_valid": True,
            "sql_error": None,
            "result_rows": sanitized_rows,
            "column_names": col_names,
            "row_count": len(sanitized_rows),
        }

    except Exception as e:
        execution_ms = int((time.time() - start_time) * 1000)
        err_msg = str(e)
        logger.error(f"Execution failed for SQL: {sql} | Error: {err_msg}")

        # 5. Record blocked / failed execution audit log
        if user_id:
            async with AsyncSessionLocal() as db:
                await AuditLogger(db).log(
                    user_id=user_id,
                    dataset_id=dataset_id,
                    source_id=source_id,
                    question=question,
                    sql_query=sql,
                    was_blocked=True,
                    block_reason=err_msg,
                    execution_ms=execution_ms,
                )

        return {
            **state,
            "sql_valid": False,
            "sql_error": err_msg,
            "error": f"SQL execution error: {err_msg}",
            "result_rows": [],
            "column_names": [],
            "row_count": 0,
        }

