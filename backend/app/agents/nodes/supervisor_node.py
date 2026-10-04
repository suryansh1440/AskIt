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


SUPERVISOR_PROMPT = """You are a senior data analytics supervisor and orchestrator.
Analyze the user's natural language question and construct an optimal execution plan.

QUERY TYPES:
- "simple": basic lookup, record inspection, or row filtering
- "aggregation": summary aggregations (SUM, COUNT, AVG, MIN, MAX) grouped by categories
- "trend": time-series analysis over dates, months, or years
- "comparison": comparing two segments, cohorts, or periods
- "geo": geographic breakdown involving countries, cities, or regions
- "analysis": diagnostic, exploratory, or "why / what caused" questions
- "overview": exploratory, schema, or metadata questions asking what data, tables, entities, or metrics exist in this database or dataset (e.g., "what data is stored here", "tell me about this database", "explain the schema", "what can I analyze")

DECISION RULES:
1. Set query_type = "overview" and needs_analysis = true if the user asks what the database/dataset is about, what tables/columns exist, what data is stored, or what they can analyze.
2. Set needs_analysis = true if the question asks "why", "compare", "drivers", "growth rate", "explain", "segment", or seeks diagnostic or domain insight.
3. Set needs_analysis = false for direct metric lookups, simple row counts, or basic filtering (e.g. "how many users", "what is total sales", "list top 5 items") where a fast direct answer is best.
4. Set needs_geo = true if the question specifically focuses on countries, cities, regions, or location distributions.
5. Set clarification_needed = true ONLY if the question is completely ambiguous, vague, or nonsensical (e.g., "show me stuff", "xyz"). Otherwise set false and answer constructively.

Return ONLY a valid JSON object matching this schema:
{
  "query_type": "simple" | "aggregation" | "trend" | "comparison" | "geo" | "analysis" | "overview",
  "needs_analysis": boolean,
  "needs_geo": boolean,
  "clarification_needed": boolean,
  "clarification_question": string | null
}
"""


async def supervisor_node(state: dict) -> dict:
    """
    Node 0 (Supervisor Orchestrator):
    Inspects user intent and establishes the multi-agent routing plan.
    """
    job_id = state.get("job_id")
    question = state.get("question", "")

    await emit_progress(job_id, "supervisor", "Understanding your question & planning execution...")

    try:
        model_name = settings.OPENAI_MODEL or "gpt-4o-mini"
        llm = ChatOpenAI(
            model=model_name,
            temperature=0.0,
            api_key=settings.OPENAI_API_KEY,
            model_kwargs={"response_format": {"type": "json_object"}},
        )

        messages = [
            SystemMessage(content=SUPERVISOR_PROMPT),
            HumanMessage(content=f"User question: \"{question}\""),
        ]

        response = await llm.ainvoke(messages)
        plan: SupervisorPlan = json.loads(str(response.content).strip())

        logger.info(f"Supervisor plan for '{question}': {plan}")

        # If user question is too ambiguous, request clarification
        if plan.get("clarification_needed") and plan.get("clarification_question"):
            return {
                **state,
                "plan": plan,
                "error": f"CLARIFICATION: {plan['clarification_question']}",
            }

        return {
            **state,
            "plan": plan,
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
        }
        return {
            **state,
            "plan": fallback_plan,
        }
