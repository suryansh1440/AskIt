import json
import logging
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
from app.schemas.visualization import ChartSpec
from app.config import settings
from app.core.socket_manager import emit_progress

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are an expert data visualization and business intelligence analyst.
Given a user's analytical question, the SQL query used, and a sample of the executed DuckDB result rows,
choose the optimal chart type and generate a precise JSON chart specification.

CHART SELECTION RULES:
1. "bar": Best for comparing categorical groupings or rankings (e.g., revenue by country, customer count by city).
   - If the data has two categorical dimensions (e.g., Exam Type + Time Slot, or Date + Region) and a numeric metric, choose the primary time or category for "x", and specify the secondary category column in "series" for grouped multi-series bars!
2. "line": Best for time-series trends over dates or years (e.g., monthly sales, signups over time).
   - Can use "series" to plot multiple lines across categories.
3. "pie": Best for proportional composition when there are 7 or fewer distinct categories summing to a whole (e.g., share by plan).
4. "scatter": Best for correlation between two continuous numeric metrics (e.g., age vs spending).
5. "table": Use when the result has many unaggregated columns, free-form text, or doesn't fit standard charts.
6. "none": Use if no visual chart is appropriate.

Return ONLY a valid JSON object matching this schema:
{
  "type": "bar" | "line" | "pie" | "scatter" | "table",
  "x": "exact_column_name_for_x_axis",
  "y": "exact_column_name_for_y_axis",
  "series": "exact_column_name_for_grouping_or_null",
  "title": "Clear concise chart title",
  "description": "One sharp sentence summarizing the key insight or highest/lowest performer from the data",
  "x_label": "X Axis Label",
  "y_label": "Y Axis Label"
}
"""


def _heuristic_fallback(rows: list, question: str) -> ChartSpec:
    """Deterministic fallback chart spec if LLM is unreachable or malformed."""
    if not rows:
        return ChartSpec(type="table", title="Results", description="No data found")

    sample_row = rows[0]
    cols = list(sample_row.keys())

    if len(cols) == 2:
        col0_val = sample_row[cols[0]]
        col1_val = sample_row[cols[1]]

        # If second is numeric
        if isinstance(col1_val, (int, float)):
            # If first is date-like
            if any(k in cols[0].lower() for k in ["date", "year", "month", "day", "time"]):
                return ChartSpec(
                    type="line",
                    x=cols[0],
                    y=cols[1],
                    title=f"{cols[1].replace('_', ' ').title()} over {cols[0].replace('_', ' ').title()}",
                    description=f"Trend of {cols[1]} by {cols[0]}.",
                    x_label=cols[0].replace("_", " ").title(),
                    y_label=cols[1].replace("_", " ").title(),
                )
            # Categorical
            return ChartSpec(
                type="bar",
                x=cols[0],
                y=cols[1],
                title=f"{cols[1].replace('_', ' ').title()} by {cols[0].replace('_', ' ').title()}",
                description=f"Comparison of {cols[1]} across {cols[0]}.",
                x_label=cols[0].replace("_", " ").title(),
                y_label=cols[1].replace("_", " ").title(),
            )

    return ChartSpec(
        type="table",
        title="Query Results",
        description=f"Displaying {len(rows)} result rows.",
    )


async def visualization_node(state: dict) -> dict:
    """
    Node 4 (Visualization & Insights):
    Analyzes query result shape and synthesizes the optimal ChartSpec and analytical takeaway.
    """
    if state.get("error") or not state.get("result_rows"):
        return {**state, "chart_spec": None}

    rows = state["result_rows"]
    if len(rows) == 0:
        return {**state, "chart_spec": None}

    question = state.get("question", "")
    sql = state.get("generated_sql", "")
    columns = list(rows[0].keys())
    sample_preview = rows[:6]

    prompt_payload = {
        "question": question,
        "sql_query": sql,
        "columns": columns,
        "row_count": len(rows),
        "sample_rows": sample_preview,
    }

    user_message = f"Analyze these query results and output the ChartSpec JSON:\n{json.dumps(prompt_payload, default=str, indent=2)}"

    try:
        model_name = settings.OPENAI_MODEL or "gpt-4o-mini"
        llm = ChatOpenAI(
            model=model_name,
            temperature=0.0,
            api_key=settings.OPENAI_API_KEY,
            model_kwargs={"response_format": {"type": "json_object"}},
        )

        messages = [
            SystemMessage(content=SYSTEM_PROMPT),
            HumanMessage(content=user_message),
        ]

        response = await llm.ainvoke(messages)
        parsed = json.loads(str(response.content).strip())

        # Validate against ChartSpec
        chart_spec = ChartSpec(
            type=parsed.get("type", "table"),
            x=parsed.get("x"),
            y=parsed.get("y"),
            series=parsed.get("series"),
            title=parsed.get("title", "Query Results"),
            description=parsed.get("description", ""),
            x_label=parsed.get("x_label"),
            y_label=parsed.get("y_label"),
        )

        return {
            **state,
            "chart_spec": chart_spec,
        }

    except Exception as e:
        logger.warning(f"Visualization agent fallback: {e}")
        fallback_spec = _heuristic_fallback(rows, question)
        return {
            **state,
            "chart_spec": fallback_spec,
        }
