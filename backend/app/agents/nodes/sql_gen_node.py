import logging
import sqlglot
from sqlglot import exp
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
from app.config import settings
from app.core.socket_manager import emit_progress

logger = logging.getLogger(__name__)

def _build_system_prompt(dialect: str) -> str:
    dialect_upper = dialect.upper()
    date_guidance = (
        "- `DATE_TRUNC('month', col)` or `TO_CHAR(col, 'YYYY-MM')`\n"
        "   - `DATE_TRUNC('year', col)` or `TO_CHAR(col, 'YYYY')`\n"
        "   - `DATE_TRUNC('day', col)`\n"
        "   - Use `ILIKE` for case-insensitive string filtering."
        if dialect == "postgresql"
        else (
            "- `DATE_FORMAT(col, '%Y-%m')` or `DATE_FORMAT(col, '%Y')`\n"
            "   - `DATE(col)`\n"
            "   - Use `LIKE` or lower-cased comparisons."
            if dialect == "mysql"
            else (
                "- `date_trunc('month', col)` or `strftime(col, '%Y-%m')`\n"
                "   - `date_trunc('year', col)` or `strftime(col, '%Y')`\n"
                "   - `date_trunc('day', col)`\n"
                "   - Use `ILIKE` for case-insensitive string filtering."
            )
        )
    )

    join_guidance = (
        "4. When answering questions that require data across multiple tables, write clean relational JOINs matching corresponding ID/key columns.\n"
        if dialect in ("postgresql", "mysql")
        else ""
    )

    return f"""You are an expert {dialect_upper} SQL data analyst.
Your task is to write a single, optimized, read-only {dialect_upper} SQL SELECT query to answer the user's natural language question.

CRITICAL RULES:
1. ONLY generate a SELECT or WITH (CTE) query. Never output INSERT, UPDATE, DELETE, DROP, CREATE, ALTER, etc.
2. Use ONLY the table and column names provided in the Schema Context.
3. Quote table and column names appropriately if they contain special characters.
{join_guidance}5. For temporal/date grouping in {dialect_upper}, use standard date functions:
   {date_guidance}
6. Include proper `GROUP BY` and `ORDER BY` when computing aggregates.
7. Unless the user explicitly requests all rows or a specific count, add `LIMIT 100` to prevent oversized data transfers.
8. Output ONLY the raw SQL statement. Do NOT include markdown fences, backticks, or conversational explanations.
9. ABSOLUTELY NEVER output prepared statement parameter placeholders or question marks (e.g. `?`, `$1`, `:param`, `<value>`).
   - Every filter value in WHERE clauses MUST be an explicit literal value (e.g. 'active', 100).
   - If the user asks for count/metrics "by" or "for" a column (e.g. "count for reg_no" or "participant count for reg_no") without giving a specific value:
     * Either GROUP BY that column (e.g. `SELECT "reg_no", COUNT(*) AS participant_count FROM ... GROUP BY "reg_no" ORDER BY participant_count DESC LIMIT 100`)
     * Or filter for non-null values (`WHERE "reg_no" IS NOT NULL`)
     * Or count distinct values (`SELECT COUNT(DISTINCT "reg_no") AS participant_count FROM ...`)
   - NEVER generate a template or parameterized query with `?` as a value. All SQL must be fully executable immediately.
"""


async def sql_gen_node(state: dict) -> dict:
    """
    Node 2 (SQL Generation):
    Generates an accurate dialect-aware SQL query (DuckDB, PostgreSQL, MySQL) using the LLM and schema context.
    """
    job_id = state.get("job_id")
    schema_context = state.get("schema_context", "")
    question = state.get("question", "")
    # Use decontextualised question for SQL generation (Step 2)
    effective_question = state.get("resolved_question") or question
    is_followup = state.get("is_followup") or False
    previous_sql = state.get("previous_sql") or ""
    dialect = state.get("dialect") or "duckdb"
    plan = state.get("plan") or {}
    allowed_tables = state.get("allowed_tables") or []

    # ── Self-Correction & Retry Tracking (Feature 4.2) ─────────────────────────
    retries = state.get("retry_count") or 0
    sql_error = state.get("sql_error") or state.get("error")
    failed_sql = state.get("generated_sql")

    is_retry = bool(sql_error and failed_sql and state.get("sql_valid") is False)

    if is_retry:
        retries += 1
        await emit_progress(
            job_id,
            "sql_gen",
            f"Auto-correcting SQL error (Attempt {retries}/2)...",
            data={"attempt": retries, "previous_error": str(sql_error)[:80]},
        )
        logger.info(
            f"Self-correction retry #{retries} for question '{effective_question}'. Error: {sql_error}"
        )
    elif state.get("error"):
        # Real terminal error from supervisor/schema that cannot be retried here
        return state
    else:
        await emit_progress(job_id, "sql_gen", f"Synthesizing {dialect.upper()} SQL query...")

    # Fast deterministic inventory query for multi-table database overview questions
    if plan.get("query_type") == "overview" and allowed_tables and len(allowed_tables) > 1:
        quote = "`" if dialect == "mysql" else '"'
        parts = [f"SELECT '{t}' AS table_name, COUNT(*) AS row_count FROM {quote}{t}{quote}" for t in allowed_tables[:25]]
        inventory_sql = " UNION ALL ".join(parts) + " ORDER BY row_count DESC LIMIT 50"

        await emit_progress(
            job_id,
            "sql_gen",
            "Generated database table inventory query",
            data={"sql": inventory_sql},
        )
        logger.info(f"Generated deterministic overview SQL for '{question}': {inventory_sql}")
        return {
            **state,
            "generated_sql": inventory_sql,
        }

    system_prompt = _build_system_prompt(dialect)

    # ── SQL Context Carryover (Step 3) ────────────────────────────────────────
    # For follow-up queries, pass the previous working SQL as an explicit
    # reference so the model can reuse complex joins, CTEs, and column aliases
    # instead of re-deriving them from scratch (which risks incompatible paths).
    prev_sql_block = ""
    if is_followup and previous_sql:
        prev_sql_block = f"""
### PREVIOUS WORKING SQL QUERY (Follow-Up Context):
The user is refining or following up on the query from the previous turn:
```sql
{previous_sql}
```
DRILL-DOWN INSTRUCTIONS:
- You MAY reuse the existing table joins, CTEs, column aliases, and metric
  calculations from the previous query where they still apply.
- MODIFY only the parts that need to change: WHERE clause filters, GROUP BY
  dimensions, date ranges, or aggregation columns — to satisfy the current question.
- Do NOT carry over any WHERE/HAVING filters that contradict or are irrelevant
  to the new question.
- Do NOT re-derive table join paths if the previous query already expresses them
  correctly.
"""

    # ── Self-Correction Error Context (Feature 4.2) ───────────────────────────
    retry_error_block = ""
    if is_retry:
        retry_error_block = f"""
### ⚠️ PREVIOUS SQL QUERY FAILED TO EXECUTE:
The following SQL query was generated on the previous attempt:
```sql
{failed_sql}
```
The database returned this execution error:
{sql_error}

CRITICAL SELF-CORRECTION INSTRUCTIONS:
- Carefully analyze why the database rejected the SQL above (e.g. column not found, typo in column name, invalid syntax, missing table qualification, grouping mismatch, or unsupplied parameter).
- Examine the Database Schema Context below to find the EXACT valid column names and types in the table.
- Output ONLY a corrected, directly executable {dialect.upper()} SQL query that fixes the error and answers the user question.
"""

    user_prompt = f"""### Database Schema Context:
{schema_context}
{retry_error_block if is_retry else prev_sql_block}
### User Analytical Question:
"{effective_question}"

Write the {dialect.upper()} SQL query to answer this question accurately."""


    try:
        model_name = settings.OPENAI_MODEL or "gpt-4o-mini"
        llm = ChatOpenAI(
            model=model_name,
            temperature=0.0,
            api_key=settings.OPENAI_API_KEY,
        )

        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_prompt),
        ]

        response = await llm.ainvoke(messages)
        content = str(response.content).strip()

        # Clean code fences if LLM included any
        if content.startswith("```"):
            lines = content.splitlines()
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].startswith("```"):
                lines = lines[:-1]
            content = "\n".join(lines).strip()

        clean_sql = content.rstrip(";")

        # Self-healing check: ensure query has no unfilled parameter placeholders (?, $1, :name)
        try:
            tree = sqlglot.parse_one(clean_sql, read=dialect)
            placeholders = list(tree.find_all(exp.Placeholder))
            if placeholders:
                logger.warning(
                    f"LLM produced SQL with {len(placeholders)} placeholder(s): {clean_sql}. "
                    "Re-prompting model to eliminate placeholders..."
                )
                fix_messages = [
                    SystemMessage(content=system_prompt),
                    HumanMessage(content=user_prompt),
                    response,
                    HumanMessage(
                        content=(
                            "CRITICAL ERROR: Your SQL query contains unsupplied parameter placeholders ('?'). "
                            "Every query must be immediately executable without external parameters. "
                            "Do NOT use '?' in WHERE clauses. If the user asked for counts/metrics by a column "
                            "without providing a specific value, GROUP BY that column, use COUNT(DISTINCT col), "
                            "or filter WHERE col IS NOT NULL. Re-write the full SQL query now with NO question marks or placeholders:"
                        )
                    ),
                ]
                fix_resp = await llm.ainvoke(fix_messages)
                fix_content = str(fix_resp.content).strip()
                if fix_content.startswith("```"):
                    fix_lines = fix_content.splitlines()
                    if fix_lines[0].startswith("```"):
                        fix_lines = fix_lines[1:]
                    if fix_lines and fix_lines[-1].startswith("```"):
                        fix_lines = fix_lines[:-1]
                    fix_content = "\n".join(fix_lines).strip()
                clean_sql = fix_content.rstrip(";")
                logger.info(f"Self-healed SQL query: {clean_sql}")
        except Exception as pe:
            logger.debug(f"Placeholder parse check error: {pe}")

        await emit_progress(
            job_id,
            "sql_gen",
            "SQL query synthesized successfully",
            data={"sql": clean_sql},
        )

        logger.info(f"Generated SQL for '{effective_question}': {clean_sql}")

        return {
            **state,
            "generated_sql": clean_sql,
            "retry_count": retries,
            "sql_error": None,
            "error": None,
            "sql_valid": None,
        }

    except Exception as e:
        logger.error(f"SQL generation failed for question '{question}': {e}")
        return {
            **state,
            "error": f"Failed to generate SQL: {str(e)}",
            "retry_count": retries,
        }
