import json
import logging
from typing import TypedDict, Literal, Optional
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
from app.config import settings
from app.core.socket_manager import emit_progress

logger = logging.getLogger(__name__)


class SupervisorPlan(TypedDict):
    query_type: Literal["simple", "aggregation", "trend", "comparison", "geo", "analysis", "overview"]
    needs_analysis: bool
    needs_geo: bool
    clarification_needed: bool
    clarification_question: Optional[str]
    # ── Multi-Turn Decontextualization ──────────────────────────────────────────
    is_followup: bool          # True when the question references a previous turn
    resolved_question: str     # Standalone, self-contained version of the question


SUPERVISOR_PROMPT = """You are a senior data analytics supervisor, orchestrator, and conversation decontextualizer.

Your job has TWO parts:

══════════════════════════════════════════════════════════════════════════
PART 1 — QUERY CLASSIFICATION
══════════════════════════════════════════════════════════════════════════
Analyze the user's natural language question and construct an optimal execution plan.

QUERY TYPES:
- "simple": basic lookup, record inspection, or row filtering
- "aggregation": summary aggregations (SUM, COUNT, AVG, MIN, MAX) grouped by categories
- "trend": time-series analysis over dates, months, or years
- "comparison": comparing two segments, cohorts, or periods
- "geo": geographic breakdown involving countries, cities, or regions
- "analysis": diagnostic, exploratory, or "why / what caused" questions
- "overview": exploratory, schema, or metadata questions asking what data, tables, entities, or metrics exist in this database or dataset

DECISION RULES:
1. Set query_type = "overview" and needs_analysis = true if the user asks what the database/dataset is about, what tables/columns exist, what data is stored, or what they can analyze.
2. Set needs_analysis = true if the question asks "why", "compare", "drivers", "growth rate", "explain", "segment", or seeks diagnostic or domain insight.
3. Set needs_analysis = false for direct metric lookups, simple row counts, or basic filtering where a fast direct answer is best.
4. Set needs_geo = true if the question specifically focuses on countries, cities, regions, or location distributions.
5. Set clarification_needed = true ONLY if the question is completely ambiguous, vague, or nonsensical (e.g., "show me stuff", "xyz"). Otherwise set false and answer constructively.

══════════════════════════════════════════════════════════════════════════
PART 2 — QUERY DECONTEXTUALIZATION (COREFERENCE RESOLUTION)
══════════════════════════════════════════════════════════════════════════
Determine if the current question is a follow-up referencing previous turns, and if so, rewrite it into a COMPLETE, SELF-CONTAINED standalone analytical question that can be understood with zero prior context.

RULES:
- If the question contains pronouns, implicit references ("that", "it", "those", "them"), temporal shortcuts ("last year", "previous month", "same period"), filter refinements ("filter to X", "break down by Y"), or is clearly continuing a previous line of analysis → set is_followup = true and rewrite resolved_question fully.
- If the question is a brand-new, unrelated question → set is_followup = false and set resolved_question identical to the user's question verbatim.
- resolved_question must ALWAYS be a complete, grammatically correct analytical question.

FEW-SHOT EXAMPLES:
Context: [Turn 1: "Show top 5 product categories by revenue in 2024"]
Input: "What about last year?"
→ is_followup: true
→ resolved_question: "What were the top 5 product categories by revenue in 2023?"

Context: [Turn 1: "How many users signed up this month?"]
Input: "Filter that to enterprise users"
→ is_followup: true
→ resolved_question: "How many enterprise users signed up this month?"

Context: [Turn 1: "Show total sales for Q3"]
Input: "Can you also show the average order value?"
→ is_followup: true
→ resolved_question: "What is the average order value for Q3 sales?"

Context: [Turn 1: "Show top 5 products by revenue"]
Input: "What tables are in this database?"
→ is_followup: false
→ resolved_question: "What tables are in this database?"

══════════════════════════════════════════════════════════════════════════

Return ONLY a valid JSON object matching this schema:
{
  "query_type": "simple" | "aggregation" | "trend" | "comparison" | "geo" | "analysis" | "overview",
  "needs_analysis": boolean,
  "needs_geo": boolean,
  "clarification_needed": boolean,
  "clarification_question": string | null,
  "is_followup": boolean,
  "resolved_question": string
}
"""


def _build_history_block(history: list) -> str:
    """Format compact history turns into a prompt-ready string."""
    if not history:
        return "CONVERSATION HISTORY: (None — This is the first turn)"

    snippets = []
    for turn in history:
        snippets.append(
            f"[Turn {turn['turn_index']}]\n"
            f"User: {turn['user_question']}\n"
            f"SQL: {turn.get('generated_sql') or 'N/A'}\n"
            f"Result: {turn.get('brief_summary') or 'N/A'}"
        )
    return "CONVERSATION HISTORY:\n" + "\n\n".join(snippets)


async def supervisor_node(state: dict) -> dict:
    """
    Node 0 (Supervisor Orchestrator):
    Inspects user intent, establishes the multi-agent routing plan, and
    decontextualizes follow-up questions into standalone resolved queries.
    """
    job_id = state.get("job_id")
    question = state.get("question", "")
    history = state.get("conversation_history") or []

    await emit_progress(job_id, "supervisor", "Understanding your question & planning execution...")

    try:
        model_name = settings.OPENAI_MODEL or "gpt-4o-mini"
        llm = ChatOpenAI(
            model=model_name,
            temperature=0.0,
            api_key=settings.OPENAI_API_KEY,
            model_kwargs={"response_format": {"type": "json_object"}},
        )

        history_block = _build_history_block(history)

        user_prompt = f"""{history_block}

CURRENT USER INPUT:
"{question}"
"""

        messages = [
            SystemMessage(content=SUPERVISOR_PROMPT),
            HumanMessage(content=user_prompt),
        ]

        response = await llm.ainvoke(messages)
        plan: SupervisorPlan = json.loads(str(response.content).strip())

        # Ensure resolved_question always has a sane value
        if not plan.get("resolved_question"):
            plan["resolved_question"] = question
        if "is_followup" not in plan:
            plan["is_followup"] = False

        resolved = plan.get("resolved_question", question)
        is_followup = plan.get("is_followup", False)

        logger.info(
            f"Supervisor plan for '{question}': type={plan.get('query_type')} "
            f"is_followup={is_followup} resolved='{resolved}'"
        )

        # If user question is too ambiguous, request clarification
        if plan.get("clarification_needed") and plan.get("clarification_question"):
            return {
                **state,
                "plan": plan,
                "resolved_question": resolved,
                "is_followup": is_followup,
                "error": f"CLARIFICATION: {plan['clarification_question']}",
            }

        # Emit follow-up resolution as a real-time Socket.IO progress event
        # so the user sees confirmation *before* SQL generation starts.
        if is_followup and resolved != question:
            await emit_progress(
                job_id,
                "supervisor",
                f'Understood follow-up: "{resolved}"',
                data={"resolved_question": resolved, "is_followup": True},
            )

        return {
            **state,
            "plan": plan,
            "resolved_question": resolved,
            "is_followup": is_followup,
        }

    except Exception as e:
        logger.warning(f"Supervisor planning fallback: {e}")
        is_overview = any(
            w in question.lower()
            for w in ["about this", "type of data", "what data", "schema", "tables", "stored in", "what kind of data"]
        )
        fallback_plan: SupervisorPlan = {
            "query_type": "overview" if is_overview else "aggregation",
            "needs_analysis": True,
            "needs_geo": any(w in question.lower() for w in ["country", "city", "region", "location"]),
            "clarification_needed": False,
            "clarification_question": None,
            "is_followup": False,
            "resolved_question": question,
        }
        return {
            **state,
            "plan": fallback_plan,
            "resolved_question": question,
            "is_followup": False,
        }
