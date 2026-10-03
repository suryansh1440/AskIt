# STEP-12 — Full LangGraph Multi-Agent Supervisor

---

## ✅ Previous Progress
- ✅ STEP-01–03: Infrastructure + auth
- ✅ STEP-04–06: File upload, ingestion, profiling
- ✅ STEP-07–08: Semantic layer + schema RAG
- ✅ STEP-09: Basic query agent (schema → SQL → execute)
- ✅ STEP-10: Visualization agent
- ✅ STEP-11: Evidence/provenance

---

## 🎯 Goal
Upgrade the basic 3-node query agent into a **full multi-agent supervisor** using LangGraph.

The supervisor decides which agents to run based on the type of question:

```
"How many orders?"        → SQL only
"Why did sales fall?"     → SQL + analysis
"Show me sales on map"    → SQL + geo visualization
"Forecast next quarter"   → SQL + Python analysis
```

Each agent is specialized. They all share a common state and are orchestrated by the Supervisor.

After this step, you have a production-grade agent system that is easily extensible — adding a new agent is just adding a new LangGraph node.

---

## 📐 Design (OOP / SOLID)

### Agent graph

```
User Question
      ↓
 SupervisorNode      ← decides the plan
      ↓
  ┌───────────────────────────────┐
  │                               │
SchemaNode                  (already built)
  │
SQLGenNode
  │
SQLValidateNode
  │
ExecuteNode
  │
  ├── if analysis needed →  AnalysisNode
  │
  └── always →  VisualizationNode → EvidenceNode → END
```

### Supervisor decision

The supervisor outputs a plan:
```python
{
  "needs_analysis": True,
  "needs_geo": False,
  "query_type": "aggregation",  # "simple" | "aggregation" | "trend" | "comparison"
  "clarification_needed": False,
}
```

### New node: AnalysisNode

For questions like "Why did sales fall?", after getting SQL results, runs statistical analysis:
- trend detection
- comparison with previous period
- biggest driver identification

Returns a `summary` string (natural language insight) to include in the response.

---

## 📁 Files to Create / Modify

```
backend/
├── app/
│   ├── agents/
│   │   ├── query_agent.py             ← UPDATED (full supervisor graph)
│   │   └── nodes/
│   │       ├── supervisor_node.py     ← NEW
│   │       └── analysis_node.py      ← NEW
│   │
│   └── schemas/
│       └── query.py                  ← UPDATED (add summary + plan fields)
```

---

## 🔨 Implementation

### Step 12.1 — Update QueryState

```python
from typing import TypedDict, Literal

class SupervisorPlan(TypedDict):
    query_type: Literal["simple", "aggregation", "trend", "comparison", "geo"]
    needs_analysis: bool
    needs_geo: bool
    clarification_needed: bool
    clarification_question: str | None

class QueryState(TypedDict):
    # Input
    question: str
    dataset_id: str
    user_id: str

    # Supervisor plan
    plan: SupervisorPlan | None

    # Schema phase
    relevant_columns: list[str]
    schema_context: str

    # SQL phase
    generated_sql: str
    sql_valid: bool
    sql_error: str | None

    # Execution phase
    result_rows: list[dict]

    # Analysis phase
    analysis_summary: str | None    # NEW — natural language insight

    # Output
    chart_spec: dict | None
    evidence: dict | None
    error: str | None
```

---

### Step 12.2 — Supervisor node `agents/nodes/supervisor_node.py`

```python
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
from app.config import settings
import json

llm = ChatOpenAI(model="gpt-4o-mini", temperature=0, api_key=settings.OPENAI_API_KEY)

SUPERVISOR_PROMPT = """You are a data analytics supervisor.
Analyze the user's question and return a JSON plan.

query_type choices:
- "simple": just fetch specific rows
- "aggregation": SUM/COUNT/AVG grouped by something
- "trend": data over time
- "comparison": compare two periods or groups
- "geo": involves geographic/location data

Return ONLY this JSON:
{
  "query_type": "aggregation",
  "needs_analysis": false,
  "needs_geo": false,
  "clarification_needed": false,
  "clarification_question": null
}

Set needs_analysis=true for "why" or "because" questions.
Set needs_geo=true if the question involves maps, regions, countries, cities.
Set clarification_needed=true if the question is too ambiguous to answer."""

async def supervisor_node(state: QueryState) -> QueryState:
    """
    First node: creates a plan for what the other agents need to do.
    """
    messages = [
        SystemMessage(content=SUPERVISOR_PROMPT),
        HumanMessage(content=f"User question: {state['question']}"),
    ]

    response = await llm.ainvoke(messages)

    try:
        plan = json.loads(response.content.strip())
    except Exception:
        plan = {
            "query_type": "simple",
            "needs_analysis": False,
            "needs_geo": False,
            "clarification_needed": False,
            "clarification_question": None,
        }

    # If clarification needed, return early
    if plan.get("clarification_needed"):
        return {
            **state,
            "plan": plan,
            "error": f"CLARIFICATION: {plan.get('clarification_question', 'Please clarify your question.')}",
        }

    return {**state, "plan": plan}
```

---

### Step 12.3 — Analysis node `agents/nodes/analysis_node.py`

```python
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
from app.config import settings
import json

llm = ChatOpenAI(model="gpt-4o-mini", temperature=0, api_key=settings.OPENAI_API_KEY)

ANALYSIS_PROMPT = """You are a senior data analyst.
You are given SQL query results. Write a concise analysis (2-4 sentences).
Focus on: key finding, top driver, anomaly, or trend.
Do NOT repeat the question. Be specific with numbers.
Respond in plain English only — no markdown, no bullet points."""

async def analysis_node(state: QueryState) -> QueryState:
    """
    Optional node: generates a natural-language insight from query results.
    Only called when supervisor says needs_analysis=True.
    """
    if state.get("error") or not state.get("result_rows"):
        return state

    rows = state["result_rows"]
    question = state["question"]
    sample = rows[:10]

    prompt = f"""Question: {question}

SQL used: {state.get('generated_sql', '')}

Results (sample, up to 10 rows):
{json.dumps(sample, default=str)}

Total rows: {len(rows)}

Write a brief analytical insight."""

    messages = [
        SystemMessage(content=ANALYSIS_PROMPT),
        HumanMessage(content=prompt),
    ]

    response = await llm.ainvoke(messages)
    return {**state, "analysis_summary": response.content.strip()}
```

---

### Step 12.4 — Routing function

```python
def route_after_execute(state: QueryState) -> str:
    """
    After SQL execution, decide next step based on supervisor plan.
    """
    if state.get("error"):
        return END

    plan = state.get("plan") or {}
    if plan.get("needs_analysis"):
        return "analysis"
    return "visualize"

def route_after_supervisor(state: QueryState) -> str:
    if state.get("error"):
        return END
    return "schema"
```

---

### Step 12.5 — Full graph `agents/query_agent.py` (final version)

```python
from langgraph.graph import StateGraph, END
from app.agents.nodes.supervisor_node import supervisor_node
from app.agents.nodes.schema_node import schema_node
from app.agents.nodes.sql_gen_node import sql_gen_node
from app.agents.nodes.execute_node import validate_and_execute_node
from app.agents.nodes.analysis_node import analysis_node
from app.agents.nodes.visualization_node import visualization_node
from app.agents.nodes.evidence_node import evidence_node

def build_query_agent():
    graph = StateGraph(QueryState)

    # Add all nodes
    graph.add_node("supervisor", supervisor_node)
    graph.add_node("schema", schema_node)
    graph.add_node("sql_gen", sql_gen_node)
    graph.add_node("execute", validate_and_execute_node)
    graph.add_node("analysis", analysis_node)
    graph.add_node("visualize", visualization_node)
    graph.add_node("evidence", evidence_node)

    # Entry point
    graph.set_entry_point("supervisor")

    # Edges
    graph.add_conditional_edges("supervisor", route_after_supervisor, {
        "schema": "schema",
        END: END,
    })
    graph.add_edge("schema", "sql_gen")
    graph.add_edge("sql_gen", "execute")

    # After execute: go to analysis OR directly to visualize
    graph.add_conditional_edges("execute", route_after_execute, {
        "analysis": "analysis",
        "visualize": "visualize",
        END: END,
    })

    graph.add_edge("analysis", "visualize")
    graph.add_edge("visualize", "evidence")
    graph.add_edge("evidence", END)

    return graph.compile()

query_agent = build_query_agent()
```

---

### Step 12.6 — Update QueryResponse

```python
class QueryResponse(BaseModel):
    question: str
    plan: dict | None           # supervisor plan (for debugging)
    sql: str | None
    rows: list[dict]
    analysis_summary: str | None
    chart_spec: ChartSpec | None
    evidence: Evidence | None
    error: str | None
```

Include `analysis_summary` and `plan` in the endpoint response.

---

## ✔️ Verification

```bash
# Test 1: Simple aggregation
curl -X POST http://localhost:8000/conversations/query \
  -d '{"question": "Total revenue by region", "dataset_id": "..."}'
# plan.needs_analysis = false, analysis_summary = null

# Test 2: Analysis question
curl -X POST http://localhost:8000/conversations/query \
  -d '{"question": "Why did sales drop in Q3?", "dataset_id": "..."}'
# plan.needs_analysis = true, analysis_summary = "Sales declined 14.2%..."

# Test 3: Ambiguous question
curl -X POST http://localhost:8000/conversations/query \
  -d '{"question": "show me everything", "dataset_id": "..."}'
# error = "CLARIFICATION: Which specific metric or time period are you interested in?"
```

| Check | Expected |
|---|---|
| Simple question skips analysis node | `analysis_summary: null` |
| "Why" question runs analysis node | `analysis_summary: "..."` |
| Ambiguous question asks for clarification | `error` starts with `"CLARIFICATION:"` |
| Graph is extensible — adding a new node | Only add a new node + one edge |

---

## 📝 Notes
- This is exactly the architecture from MAC-SQL and CHESS research papers — specialized agents for decomposed sub-tasks.
- Adding a new agent (e.g., ForecastingAgent) = add a new LangGraph node + a route condition. No other changes.
- In STEP-13, each node transition will emit a Socket.IO event so the frontend shows real-time progress.
- The `clarification_needed` path is the foundation of the "Ambiguity Agent" from the original plan — the system asks instead of guessing.
