import re
from typing import List, Optional, Tuple, Set
import sqlglot
from sqlglot import exp

BLOCKED_STATEMENT_TYPES = {
    exp.Drop,
    exp.Delete,
    exp.Update,
    exp.Insert,
    exp.Alter,
    exp.Create,
    exp.TruncateTable,
    exp.Command,
    exp.Transaction,
    exp.Commit,
    exp.Rollback,
    exp.Grant,
}

BLOCKED_STATEMENTS = {
    "drop",
    "delete",
    "update",
    "insert",
    "alter",
    "create",
    "truncate",
    "copy",
    "load",
    "replace",
    "grant",
    "revoke",
    "commit",
    "rollback",
}

BLOCKED_STORAGE_FUNCTIONS = {
    "read_csv",
    "read_csv_auto",
    "read_parquet",
    "read_json",
    "read_json_auto",
    "write_csv",
    "write_parquet",
    "copy",
    "read_blob",
    "scan_parquet",
    "scan_csv",
    "import_database",
    "export_database",
}


class SQLGuard:
    """
    Multi-layer AST-based SQL validation before execution.
    Protects both embedded DuckDB and live PostgreSQL/MySQL connections.
    Hard security layer — LLM prompt instructions alone are insufficient.
    """

    def validate(
        self,
        sql: str,
        allowed_tables: Optional[List[str]] = None,
    ) -> Tuple[bool, str]:
        """
        Returns (is_valid, reason).
        is_valid=True means the SQL is strictly read-only and safe to execute.
        allowed_tables: if provided, only these tables can be queried.
        """
        if not sql or not sql.strip():
            return False, "SQL query is empty."

        clean_sql = sql.strip()
        sql_lower = clean_sql.lower()

        # 1. Must start with SELECT or WITH (for CTE queries)
        if not (sql_lower.startswith("select") or sql_lower.startswith("with")):
            return False, "Only SELECT queries are allowed."

        # 2. Block comment-based injection
        if "--" in clean_sql or "/*" in clean_sql or "*/" in clean_sql:
            return False, "SQL comments are not allowed."

        # 3. Disallow multiple statements / internal semicolons
        if clean_sql.count(";") > 1 or (
            clean_sql.count(";") == 1 and not clean_sql.rstrip().endswith(";")
        ):
            return False, "Multiple statements are not allowed."

        # Strip trailing semicolon for AST parsing
        ast_sql = clean_sql.rstrip(";")

        # 4. AST parse and inspect
        try:
            tree = sqlglot.parse_one(ast_sql, read="duckdb")
        except Exception as e:
            # Also attempt generic sqlglot parse if dialect-specific parse fails
            try:
                tree = sqlglot.parse_one(ast_sql)
            except Exception:
                return False, f"SQL parse error: {str(e)}"

        if not tree:
            return False, "SQL could not be parsed."

        # 5. Check AST for blocked statement types
        for node in tree.walk():
            for blocked_type in BLOCKED_STATEMENT_TYPES:
                if isinstance(node, blocked_type):
                    return (
                        False,
                        f"Statement type '{type(node).__name__}' is not allowed.",
                    )

            # Block unsupplied parameter placeholders (?, $1, :name)
            if isinstance(node, exp.Placeholder):
                return False, "Query contains unsupplied parameter placeholders ('?'). All queries must use explicit values or GROUP BY."

            # Block dangerous functions
            if hasattr(node, "name") and str(node.name).lower() in BLOCKED_STORAGE_FUNCTIONS:
                return False, f"Direct storage function '{node.name}' is blocked."
            if hasattr(node, "this") and str(node.this).lower() in BLOCKED_STORAGE_FUNCTIONS:
                return False, f"Direct storage function '{node.this}' is blocked."

        # 6. String check for direct storage functions
        for fn in BLOCKED_STORAGE_FUNCTIONS:
            # Match whole function name followed by '(' or space
            if re.search(rf"\b{fn}\s*\(", sql_lower):
                return False, f"Direct storage function '{fn}' is blocked."

        # 7. Table allowlist check if provided
        if allowed_tables:
            allowed_set = {t.lower().strip('"').strip("'") for t in allowed_tables}
            tables_in_query = {
                t.name.lower().strip('"').strip("'")
                for t in tree.find_all(exp.Table)
                if t.name
            }
            # Exclude CTE names defined in WITH clauses from table checks
            cte_names = {
                cte.alias.lower().strip('"').strip("'")
                for cte in tree.find_all(exp.CTE)
                if cte.alias
            }
            query_external_tables = tables_in_query - cte_names

            for table in query_external_tables:
                if table not in allowed_set:
                    return False, f"Access to table '{table}' is not allowed."

        return True, "OK"
