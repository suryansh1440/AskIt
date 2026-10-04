import json
import logging
from typing import Optional
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
from app.config import settings
from app.core.socket_manager import emit_progress

logger = logging.getLogger(__name__)

# ==============================================================================
# PROMPT 1: CONCISE DIRECT ANSWER (When needs_analysis == False)
# Used for direct lookups, simple aggregations, single-metric queries, basic counts.
# Fast, clear, zero duplicate data.
# ==============================================================================
CONCISE_ANSWER_PROMPT = """You are a sharp, concise data assistant.
Your task is to give a fast, direct answer to the user's question based strictly on the query results.

CRITICAL RULES:
1. State the direct answer upfront in 1 to 2 clear, crisp sentences citing the primary figure(s).
2. ZERO DUPLICATE DATA: Do NOT repeat the raw table rows, do NOT list out items, and do NOT create bullet points or section headers. (The user can already see the interactive chart and data table right below).
3. Bold the primary metrics or values (e.g., **7 users**, **$14,250**, **42.5%**).
4. Keep the entire response under 45 words. Be direct, professional, and natural.
"""

# ==============================================================================
# PROMPT 2: DEEP DOMAIN & STATISTICAL ANALYSIS (When needs_analysis == True)
# Used for overview queries, "why" questions, comparisons, growth drivers, anomalies.
# ==============================================================================
DEEP_ANALYSIS_PROMPT = """You are a world-class principal data analyst and business intelligence copilot.
Your job is to transform raw query results and database schemas into sharp, executive-level answers, domain insights, and actionable context.

You must adapt your answer style based on the query category:

### SCENARIO A: DATABASE OVERVIEW / EXPLORATORY QUESTIONS
(e.g., "what type of data is stored in this database", "tell me about this database", "what tables exist", "explain the schema", "what can I analyze")
Provide a comprehensive, domain-rich overview formatted with clean Markdown:
1. **Domain & Purpose Summary**: Infer the real-world domain (e.g., Argo oceanographic research floats monitoring ocean temperatures and salinity, e-commerce order fulfillment, customer subscription analytics, sensor IoT telemetry, etc.) and explain what the system tracks.
2. **Core Tables Breakdown**: For each table found in the database, provide a clear bullet point with the table name in backticks and a concise explanation of what it stores and how it relates to other tables.
3. **Key Metrics & Dimensions**: Point out the primary measurements (metrics, physical units, statuses) and identifiers/timestamps/coordinates available.
4. **Suggested Questions to Explore**: Provide 3 to 4 bulleted sample questions the user can ask next to uncover interesting insights.

### SCENARIO B: DIAGNOSTIC, COMPARISON, TREND DRIVER & SEGMENTATION QUESTIONS
(e.g., "why did sales drop", "compare tier A vs tier B", "what are the main drivers of churn", "explain the trend")
Provide a structured executive briefing:
1. **Direct Takeaway**: Clearly and directly answer the question upfront citing the exact numbers, totals, or percentage shifts.
2. **Key Drivers & Context**: 2 to 3 concise, high-impact bullet points highlighting top drivers, notable comparisons, patterns, or anomalies observed in the data.
3. **Operational Interpretation**: A short sentence explaining what these numbers signify or suggest for further inquiry.

FORMATTING RULES:
- Use clean GitHub-flavored Markdown (bolding for emphasis, backticks for `column_name` or `table_name`, and `- ` for bullet points).
- Avoid robotic phrases like "Based on the SQL query provided". Speak directly and authoritatively like a senior data partner.
- Do NOT repeat the raw data table row-by-row; summarize it with insight.
"""


async def analysis_node(state: dict) -> dict:
    """
    Node 3b (Analytical Narrative & Insight Synthesis):
    Synthesizes natural language domain explanations and executive answers for every query.
    - If needs_analysis is False: Generates a fast 1-2 sentence direct answer with zero duplicate data.
    - If needs_analysis is True: Generates a structured domain breakdown and deep statistical analysis.
    """
    if state.get("error"):
        return state

    rows = state.get("result_rows") or []
    job_id = state.get("job_id")
    question = state.get("question", "")
    # Use decontextualised question for analysis narrative (Step 3)
    effective_question = state.get("resolved_question") or question
    sql = state.get("generated_sql", "")
    schema_context = state.get("schema_context", "")
    dialect = state.get("dialect", "duckdb")
    plan = state.get("plan") or {}
    query_type = plan.get("query_type", "aggregation")
    # Compact history for comparative narrative (never raw rows)
    history = state.get("conversation_history") or []

    # Check whether deep analysis is requested
    needs_deep_analysis = bool(
        plan.get("needs_analysis", False) or query_type in ("overview", "analysis")
    )

    if needs_deep_analysis:
        await emit_progress(job_id, "analysis", "Synthesizing deep domain narrative & analytical insights...")
        active_system_prompt = DEEP_ANALYSIS_PROMPT
        temperature = 0.2
        max_tokens = 650
    else:
        await emit_progress(job_id, "analysis", "Summarizing direct answer...")
        active_system_prompt = CONCISE_ANSWER_PROMPT
        temperature = 0.0
        max_tokens = 120

    sample_preview = rows[:25]  # Sample for LLM inspection

    prompt_payload = {
        "user_question": effective_question,
        "original_user_input": question,   # Raw input kept for logging clarity
        "query_type": query_type,
        "needs_analysis": needs_deep_analysis,
        "dialect": dialect,
        "total_rows_returned": len(rows),
        "executed_sql": sql,
        "database_schema_context": schema_context,
        "results_sample": sample_preview,
    }

    # Attach recent compact history so the analyst can reference prior results
    # in comparative language (e.g. "this is 12% lower than last turn's $4.2M").
    # Only include summaries — never raw rows.
    if history:
        prompt_payload["conversation_history"] = [
            {
                "turn": t["turn_index"],
                "question": t["user_question"],
                "summary": t.get("brief_summary") or "(no summary)",
            }
            for t in history
        ]

    user_message = (
        f"Please analyze these results and answer the user question:\n"
        f"{json.dumps(prompt_payload, default=str, indent=2)}"
    )

    try:
        model_name = settings.OPENAI_MODEL or "gpt-4o-mini"
        llm = ChatOpenAI(
            model=model_name,
            temperature=temperature,
            max_tokens=max_tokens,
            api_key=settings.OPENAI_API_KEY,
        )

        messages = [
            SystemMessage(content=active_system_prompt),
            HumanMessage(content=user_message),
        ]

        response = await llm.ainvoke(messages)
        summary = str(response.content).strip()

        logger.info(
            f"Generated analysis for '{effective_question}' (deep={needs_deep_analysis}, len={len(summary)}): "
            f"{summary[:90]}..."
        )

        return {
            **state,
            "analysis_summary": summary,
        }

    except Exception as e:
        logger.warning(f"Analysis node generation failed: {e}")
        # Provide a clean fallback rather than silence
        fallback_summary = (
            f"Executed query returned {len(rows)} record(s). "
            f"Review the data table and visualization below for complete details."
        )
        return {
            **state,
            "analysis_summary": fallback_summary,
        }
