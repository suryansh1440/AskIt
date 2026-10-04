import json
import logging
from typing import TypedDict, Literal, Optional
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
from app.config import settings
from app.core.socket_manager import emit_progress

logger = logging.getLogger(__name__)


class SupervisorPlan(TypedDict):
    query_type: Literal["simple", "aggregation", "trend", "comparison", "geo", "analysis"]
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

DECISION RULES:
1. Set needs_analysis = true if the question asks "why", "compare", "drivers", "growth rate", "explain", "segment", or seeks diagnostic insight.
2. Set needs_geo = true if the question specifically focuses on countries, cities, regions, or location distributions.
3. Set clarification_needed = true ONLY if the question is completely ambiguous, vague, or nonsensical (e.g., "show me stuff", "xyz"). Otherwise set false and answer constructively.

Return ONLY a valid JSON object matching this schema:
{
  "query_type": "simple" | "aggregation" | "trend" | "comparison" | "geo" | "analysis",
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
        # Default fallback plan
        fallback_plan: SupervisorPlan = {
            "query_type": "aggregation",
            "needs_analysis": "why" in question.lower() or "explain" in question.lower(),
            "needs_geo": any(w in question.lower() for w in ["country", "city", "region", "location"]),
            "clarification_needed": False,
            "clarification_question": None,
        }
        return {
            **state,
            "plan": fallback_plan,
        }
