import logging
from typing import TypedDict, List, Dict, Any, Optional
from app.schemas.conversation_memory import CompactTurn
from langgraph.graph import StateGraph, START, END
from app.agents.nodes.general_node import router_node, general_query_node
from app.agents.nodes.supervisor_node import supervisor_node, SupervisorPlan
from app.agents.nodes.schema_node import schema_node
from app.agents.nodes.sql_gen_node import sql_gen_node
from app.agents.nodes.execute_node import validate_and_execute_node
from app.agents.nodes.analysis_node import analysis_node
from app.agents.nodes.visualization_node import visualization_node
from app.agents.nodes.evidence_node import evidence_node
from app.schemas.visualization import ChartSpec
from app.schemas.evidence import Evidence


class QueryState(TypedDict):
    """Shared state passed between all agent nodes in the LangGraph Multi-Agent Supervisor pipeline."""

    # ── Core Input ────────────────────────────────────────────────────────────
    job_id: Optional[str]
    question: str                         # Raw user input (may contain pronouns / references)
    resolved_question: Optional[str]      # Decontextualised standalone prompt (filled by supervisor)
    is_followup: Optional[bool]           # True when question refers to a previous turn

    # ── Identifiers ───────────────────────────────────────────────────────────
    dataset_id: Optional[str]
    source_id: Optional[str]
    user_id: Optional[str]
    conversation_id: Optional[str]        # Persisted conversation the turn belongs to

    # ── Multi-Turn Memory (Token-Budgeted, ≤ 600 tokens) ─────────────────────
    conversation_history: Optional[List[CompactTurn]]  # Up to 3 recent CompactTurns
    previous_sql: Optional[str]           # SQL from the immediately preceding turn

    # ── Intent Classification ─────────────────────────────────────────────────
    intent: Optional[str]

    # ── Supervisor Plan ───────────────────────────────────────────────────────
    plan: Optional[SupervisorPlan]

    # ── Schema Context & Engine Dialect ──────────────────────────────────────
    dialect: Optional[str]  # "duckdb" | "postgresql" | "mysql"
    table_name: Optional[str]
    allowed_tables: Optional[List[str]]
    relevant_columns: Optional[List[str]]
    schema_context: Optional[str]

    # ── SQL Generation & Execution ────────────────────────────────────────────
    generated_sql: Optional[str]
    sql_valid: Optional[bool]
    sql_error: Optional[str]
    result_rows: Optional[List[Dict[str, Any]]]
    column_names: Optional[List[str]]
    row_count: Optional[int]

    # ── Self-Correction & Retry Tracking (Feature 4.2) ─────────────────────────
    retry_count: Optional[int]
    last_sql_error: Optional[str]

    # ── Deep Statistical / Business Analysis ──────────────────────────────────
    analysis_summary: Optional[str]

    # ── Visualization & Provenance ────────────────────────────────────────────
    chart_spec: Optional[ChartSpec]
    evidence: Optional[Evidence]
    error: Optional[str]


def route_after_router(state: QueryState) -> str:
    """If general conversational query, route to general node; otherwise route to supervisor."""
    if state.get("intent") == "general":
        return "general"
    return "supervisor"


def route_after_supervisor(state: QueryState) -> str:
    """If clarification is needed or planning failed, route directly to evidence."""
    if state.get("error"):
        return "evidence"
    return "schema"


def route_after_schema(state: QueryState) -> str:
    """If schema lookup failed, route to evidence."""
    if state.get("error"):
        return "evidence"
    return "sql_gen"


def route_after_sql_gen(state: QueryState) -> str:
    """If SQL synthesis failed, route to evidence."""
    if state.get("error"):
        return "evidence"
    return "execute"


logger = logging.getLogger(__name__)

MAX_SQL_RETRIES = 2


def route_after_execute(state: QueryState) -> str:
    """
    After SQL execution:
    1. If an overview query, proceed to analysis even if raw rows are empty.
    2. If SQL execution failed (syntax error, missing column, dialect mismatch)
       and retries are under MAX_SQL_RETRIES, route back to `sql_gen` for self-correction.
    3. If query succeeded with rows, proceed to `analysis`.
    4. Otherwise, route to `evidence`.
    """
    plan = state.get("plan") or {}
    if plan.get("query_type") == "overview":
        # Ensure error is cleared so analysis can proceed smoothly
        if state.get("error"):
            state["error"] = None
        return "analysis"

    has_error = bool(state.get("error") or state.get("sql_error"))
    retries = state.get("retry_count") or 0

    if has_error and retries < MAX_SQL_RETRIES:
        err_msg = str(state.get("sql_error") or state.get("error") or "")
        # Do not retry if access is explicitly blocked by permission checker
        if "Access Denied" not in err_msg and "Permission denied" not in err_msg:
            logger.info(
                f"SQL execution failed ({err_msg[:60]}). Routing back to sql_gen for self-correction (Attempt {retries + 1}/{MAX_SQL_RETRIES})"
            )
            return "sql_gen"

    if has_error or not state.get("result_rows"):
        return "evidence"

    return "analysis"


def build_query_agent():
    """
    Builds the full multi-agent LangGraph orchestrator:
    [Intent Router]
       ├── (general) -> [General Query Node] ──────────────────────────┐
       └── (dataset) -> [Supervisor] -> [Schema RAG] -> [SQL Generator] -> [Execute] -> [Analysis] -> [Visualize] -> [Evidence] -> END
                                                              ▲                │
                                                              └── (retry) ─────┘
    """
    builder = StateGraph(QueryState)

    # 1. Register All Specialized Agent Nodes
    builder.add_node("router", router_node)
    builder.add_node("general", general_query_node)
    builder.add_node("supervisor", supervisor_node)
    builder.add_node("schema", schema_node)
    builder.add_node("sql_gen", sql_gen_node)
    builder.add_node("execute", validate_and_execute_node)
    builder.add_node("analysis", analysis_node)
    builder.add_node("visualize", visualization_node)
    builder.add_node("evidence", evidence_node)

    # 2. Wire Flow & Conditional Routing
    builder.add_edge(START, "router")
    builder.add_conditional_edges("router", route_after_router, ["general", "supervisor"])
    builder.add_edge("general", "evidence")

    builder.add_conditional_edges("supervisor", route_after_supervisor, ["schema", "evidence"])
    builder.add_conditional_edges("schema", route_after_schema, ["sql_gen", "evidence"])
    builder.add_conditional_edges("sql_gen", route_after_sql_gen, ["execute", "evidence"])
    builder.add_conditional_edges("execute", route_after_execute, ["analysis", "sql_gen", "evidence"])
    builder.add_edge("analysis", "visualize")
    builder.add_edge("visualize", "evidence")
    builder.add_edge("evidence", END)

    return builder.compile()


# Global compiled multi-agent supervisor instance
query_agent = build_query_agent()
