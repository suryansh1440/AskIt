# STEP-10 — Visualization Agent + Chart Specs

---

## ✅ Previous Progress
- ✅ STEP-01–03: Infrastructure + auth
- ✅ STEP-04–06: File upload, ingestion, profiling
- ✅ STEP-07–08: Semantic layer + schema RAG
- ✅ STEP-09: Text-to-SQL agent — returns SQL + rows from DuckDB

---

## 🎯 Goal
After executing a query, automatically decide the best chart type and generate a **chart specification** (a JSON object that the frontend renders).

The AI never outputs JavaScript or HTML. It outputs a safe chart spec like:
```json
{
  "type": "bar",
  "x": "region",
  "y": "total_revenue",
  "title": "Revenue by Region"
}
```
The frontend interprets this and renders the chart.

After this step:
- Query response includes an optional `chart_spec` field
- Charts supported: `bar`, `line`, `pie`, `scatter`, `table`
- The frontend renders charts using ECharts/Recharts

---

## 📐 Design (OOP / SOLID)

### Single Responsibility: VisualizationAgent

One class, one job: given result rows + question → produce a chart spec.

```
ChartSpec (schemas/visualization.py)
  ├── type: "bar" | "line" | "pie" | "scatter" | "table"
  ├── x: str (column name for x-axis)
  ├── y: str | list[str] (column name(s) for y-axis)
  ├── series: str | None (column for grouping/color)
  ├── title: str
  └── description: str (one-sentence insight summary)

VisualizationNode (agents/nodes/visualization_node.py)
  └── choose_chart(question, columns, rows) → ChartSpec
```

### How chart type is decided

```
Result has 1 numeric + 1 categorical column   → bar chart
Result has 1 date + 1 numeric column          → line chart
Result has category + proportion              → pie chart
Result has 2+ numeric columns                 → scatter chart
Result has many columns                       → table
```

The LLM confirms the choice and fills in axis labels and title.

---

## 📁 Files to Create / Modify

```
backend/
├── app/
│   ├── schemas/
│   │   └── visualization.py          ← NEW — ChartSpec schema
│   │
│   ├── agents/
│   │   └── nodes/
│   │       └── visualization_node.py ← NEW — chart selection + spec
│   │
│   └── api/
│       └── conversations.py          ← UPDATED — include chart_spec in response

frontend/
├── src/
│   ├── components/
│   │   └── charts/
│   │       ├── ChartRenderer.tsx     ← NEW — renders chart from spec
│   │       ├── BarChart.tsx
│   │       ├── LineChart.tsx
│   │       └── PieChart.tsx
```

---

## 🔨 Implementation

### Step 10.1 — Chart spec schema `schemas/visualization.py`

```python
from pydantic import BaseModel
from typing import Literal

ChartType = Literal["bar", "line", "pie", "scatter", "table", "none"]

class ChartSpec(BaseModel):
    """
    Safe, serializable chart specification.
    Frontend renders this — no raw code from the AI.
    """
    type: ChartType
    x: str | None = None             # x-axis column name
    y: str | list[str] | None = None # y-axis column name(s)
    series: str | None = None        # column for grouping/color
    title: str = ""
    description: str = ""            # one-sentence insight
    x_label: str | None = None
    y_label: str | None = None
```

---

### Step 10.2 — Visualization node `agents/nodes/visualization_node.py`

```python
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
from app.schemas.visualization import ChartSpec
from app.config import settings
import json

llm = ChatOpenAI(model="gpt-4o-mini", temperature=0, api_key=settings.OPENAI_API_KEY)

SYSTEM_PROMPT = """You are a data visualization expert.
Given a user question and SQL query results, choose the best chart type and return a JSON chart specification.

Rules:
- If result has 1 categorical + 1 numeric column → use "bar"
- If result has a date column + 1 numeric column → use "line"
- If result has category + proportion/percentage → use "pie"
- If result has 2 numeric columns → use "scatter"
- If result has many columns or no clear chart → use "table"
- Always write a short description (1 sentence insight from the data)

Return ONLY valid JSON with this structure:
{
  "type": "bar",
  "x": "column_name",
  "y": "column_name",
  "series": null,
  "title": "Chart Title",
  "description": "One sentence insight",
  "x_label": "X Axis Label",
  "y_label": "Y Axis Label"
}"""

async def visualization_node(state: dict) -> dict:
    """
    Decides the best chart type and generates a ChartSpec.
    Added after the execute node in the query pipeline.
    """
    if state.get("error") or not state.get("result_rows"):
        return {**state, "chart_spec": None}

    rows = state["result_rows"]
    question = state["question"]
    sql = state.get("generated_sql", "")

    # Summarize the result for the LLM (don't send thousands of rows)
    columns = list(rows[0].keys()) if rows else []
    sample = rows[:5]  # first 5 rows as sample

    prompt = f"""User question: {question}

SQL used: {sql}

Result columns: {columns}
Sample rows (first 5): {json.dumps(sample, default=str)}
Total rows returned: {len(rows)}

Choose the best chart type and generate the specification."""

    messages = [
        SystemMessage(content=SYSTEM_PROMPT),
        HumanMessage(content=prompt),
    ]

    response = await llm.ainvoke(messages)

    try:
        spec_dict = json.loads(response.content.strip())
        chart_spec = ChartSpec(**spec_dict)
    except Exception:
        # Fallback to table if LLM response is malformed
        chart_spec = ChartSpec(
            type="table",
            title="Query Results",
            description="Results from your query",
        )

    return {**state, "chart_spec": chart_spec}
```

---

### Step 10.3 — Add visualization node to query agent

Update `agents/query_agent.py`:

```python
from app.agents.nodes.visualization_node import visualization_node

# Add node
graph.add_node("visualize", visualization_node)

# Update edges
graph.add_edge("execute", "visualize")
graph.add_edge("visualize", END)
```

---

### Step 10.4 — Update QueryResponse schema

In `schemas/query.py` (or `api/conversations.py`):

```python
from app.schemas.visualization import ChartSpec

class QueryResponse(BaseModel):
    question: str
    sql: str | None
    rows: list[dict]
    chart_spec: ChartSpec | None
    error: str | None
```

And in the endpoint, include it:
```python
return QueryResponse(
    question=body.question,
    sql=final_state.get("generated_sql"),
    rows=final_state.get("result_rows", []),
    chart_spec=final_state.get("chart_spec"),
    error=final_state.get("error"),
)
```

---

### Step 10.5 — Frontend: Install charting library

```bash
cd frontend
npm install echarts echarts-for-react
```

---

### Step 10.6 — Chart renderer `components/charts/ChartRenderer.tsx`

```typescript
"use client";

import React from "react";
import ReactECharts from "echarts-for-react";

interface ChartSpec {
  type: "bar" | "line" | "pie" | "scatter" | "table" | "none";
  x?: string;
  y?: string | string[];
  series?: string;
  title?: string;
  description?: string;
  x_label?: string;
  y_label?: string;
}

interface Props {
  spec: ChartSpec;
  rows: Record<string, unknown>[];
}

export default function ChartRenderer({ spec, rows }: Props) {
  if (!spec || spec.type === "none" || spec.type === "table") {
    return <DataTable rows={rows} />;
  }

  const option = buildEChartsOption(spec, rows);

  return (
    <div className="w-full">
      {spec.description && (
        <p className="text-sm text-gray-600 mb-2 italic">{spec.description}</p>
      )}
      <ReactECharts option={option} style={{ height: 360 }} />
    </div>
  );
}

function buildEChartsOption(spec: ChartSpec, rows: Record<string, unknown>[]) {
  const xData = rows.map((r) => String(r[spec.x!] ?? ""));
  const yData = rows.map((r) => Number(r[spec.y as string] ?? 0));

  if (spec.type === "pie") {
    return {
      title: { text: spec.title },
      tooltip: { trigger: "item" },
      series: [{
        type: "pie",
        data: rows.map((r) => ({
          name: String(r[spec.x!] ?? ""),
          value: Number(r[spec.y as string] ?? 0),
        })),
      }],
    };
  }

  return {
    title: { text: spec.title },
    tooltip: { trigger: "axis" },
    xAxis: { type: "category", data: xData, name: spec.x_label },
    yAxis: { type: "value", name: spec.y_label },
    series: [{
      type: spec.type,
      data: yData,
      smooth: spec.type === "line",
    }],
  };
}

function DataTable({ rows }: { rows: Record<string, unknown>[] }) {
  if (!rows.length) return <p className="text-gray-500">No results</p>;
  const cols = Object.keys(rows[0]);
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm border-collapse">
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c} className="border px-3 py-2 bg-gray-100 text-left font-medium">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="even:bg-gray-50">
              {cols.map((c) => (
                <td key={c} className="border px-3 py-2">{String(row[c] ?? "")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

---

## ✔️ Verification

```bash
curl -X POST http://localhost:8000/conversations/query \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"question": "What is the total revenue by region?", "dataset_id": "..."}'
```

Expected:
```json
{
  "sql": "SELECT region, SUM(revenue) ...",
  "rows": [{"region": "North", "total_revenue": 450000}, ...],
  "chart_spec": {
    "type": "bar",
    "x": "region",
    "y": "total_revenue",
    "title": "Revenue by Region",
    "description": "North region leads with the highest revenue.",
    "x_label": "Region",
    "y_label": "Total Revenue"
  }
}
```

| Check | Expected |
|---|---|
| Revenue by region → chart_spec type | `bar` |
| Sales over time → chart_spec type | `line` |
| Category share → chart_spec type | `pie` |
| Many columns result → chart_spec type | `table` |
| Frontend renders chart from spec | ✅ |

---

## 📝 Notes
- The AI never outputs JavaScript or HTML — only the JSON spec. The frontend controls rendering. This is safe and makes it easy to support different chart libraries.
- In STEP-14, the frontend workspace displays the chart + table + SQL side by side.
- Future charts (3D globe, heatmap, geo map) just need new case handling in `buildEChartsOption` and a new `ChartType` variant — the architecture doesn't change.
- Deck.gl and CesiumJS will be added in a future step for geospatial and 3D globe charts.
