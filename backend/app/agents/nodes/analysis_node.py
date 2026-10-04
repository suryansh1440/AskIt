import json
import logging
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
from app.config import settings
from app.core.socket_manager import emit_progress

logger = logging.getLogger(__name__)

ANALYSIS_PROMPT = """You are a senior business intelligence and statistical data analyst.
Given the user's analytical question, the executed SQL query, and the result rows, write a sharp, executive-level analytical summary (2 to 4 concise sentences).

RULES:
1. Highlight key metrics, top growth drivers, major contributors, or unexpected anomalies.
2. Cite exact numbers, ratios, or percentages derived directly from the results.
3. Keep the tone professional, objective, and data-driven.
4. Output in clean natural language without markdown formatting or bullet points.
"""


async def analysis_node(state: dict) -> dict:
    """
    Node 3b (Deep Statistical & Business Analysis):
    Performs diagnostic reasoning over query results when the supervisor flags needs_analysis=True.
    """
    if state.get("error") or not state.get("result_rows"):
        return state

    rows = state["result_rows"]
    if not rows:
        return state

    job_id = state.get("job_id")
    question = state.get("question", "")
    sql = state.get("generated_sql", "")

    await emit_progress(job_id, "analysis", "Performing statistical driver & cohort analysis...")
    sample_preview = rows[:12]

    prompt_payload = {
        "question": question,
        "sql_query": sql,
        "total_rows": len(rows),
        "result_sample": sample_preview,
    }

    user_message = f"Please provide an executive analytical summary for these results:\n{json.dumps(prompt_payload, default=str, indent=2)}"

    try:
        model_name = settings.OPENAI_MODEL or "gpt-4o-mini"
        llm = ChatOpenAI(
            model=model_name,
            temperature=0.0,
            api_key=settings.OPENAI_API_KEY,
        )

        messages = [
            SystemMessage(content=ANALYSIS_PROMPT),
            HumanMessage(content=user_message),
        ]

        response = await llm.ainvoke(messages)
        summary = str(response.content).strip()

        logger.info(f"Generated deep analysis for '{question}': {summary}")

        return {
            **state,
            "analysis_summary": summary,
        }

    except Exception as e:
        logger.warning(f"Analysis node generation failed: {e}")
        return state
