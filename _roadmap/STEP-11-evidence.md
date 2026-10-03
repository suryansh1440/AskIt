# STEP-11 — Evidence & Provenance (Every Answer is Auditable)

---

## ✅ Previous Progress
- ✅ STEP-01–03: Infrastructure + auth
- ✅ STEP-04–06: File upload, ingestion, profiling
- ✅ STEP-07–08: Semantic layer + schema RAG
- ✅ STEP-09: Text-to-SQL → rows
- ✅ STEP-10: Visualization agent → chart specs

---

## 🎯 Goal
Make every answer fully auditable with an **evidence trail**:

```
"Revenue dropped 14.2%"
        ↓
Source: users/abc/raw/sales.xlsx
Metric: Net Revenue = SUM(net_amt)
Period: Jul 1 – Sep 30, 2026
SQL: SELECT ...
Rows returned: 12
Confidence: Verified ✅
```

This is a key differentiator. Users can always see:
- **What** data was used
- **How** it was queried (exact SQL)
- **Where** the answer came from (file/table)
- **When** the data was last updated

After this step:
- Each message response includes an `evidence` object
- Frontend shows a collapsible "How was this calculated?" panel
- Confidence status: `verified`, `warning`, `unverified`

---

## 📐 Design (OOP / SOLID)

### Evidence is a value object — immutable once created

```
Evidence (schemas/evidence.py)
  ├── source_name: str          ("sales.xlsx")
  ├── source_type: str          ("excel_file")
  ├── dataset_id: str
  ├── table_name: str           (DuckDB table name)
  ├── sql_query: str
  ├── metric_definitions: list  ([{"label": "Revenue", "formula": "SUM(net_amt)"}])
  ├── rows_scanned: int
  ├── rows_returned: int
  ├── data_last_updated: datetime
  └── confidence: "verified" | "warning" | "unverified"

EvidenceBuilder (agents/nodes/evidence_node.py)
  └── build(state) → Evidence
```

### Confidence rules

| Status | Condition |
|---|---|
| `verified` | SQL parsed OK + rows returned + data fresh (<24h) |
| `warning` | Data is old OR nulls in relevant columns > 10% |
| `unverified` | SQL failed OR no data returned |

---

## 📁 Files to Create / Modify

```
backend/
├── app/
│   ├── schemas/
│   │   └── evidence.py                 ← NEW
│   │
│   ├── agents/
│   │   └── nodes/
│   │       └── evidence_node.py        ← NEW
│   │
│   └── api/
│       └── conversations.py            ← UPDATED — include evidence in response

frontend/
├── src/
│   ├── components/
│   │   └── evidence/
│   │       └── EvidencePanel.tsx       ← NEW — collapsible evidence view
```

---

## 🔨 Implementation

### Step 11.1 — Evidence schema `schemas/evidence.py`

```python
from pydantic import BaseModel
from datetime import datetime
from typing import Literal

class MetricDefinition(BaseModel):
    """How a specific metric was calculated."""
    label: str       # e.g. "Net Revenue"
    formula: str     # e.g. "SUM(net_amt)"
    column: str      # e.g. "net_amt"

class Evidence(BaseModel):
    """
    Full audit trail for an AI-generated answer.
    Attached to every message so the user can verify the answer.
    """
    source_name: str                     # "sales.xlsx" or "PostgreSQL: orders"
    source_type: str                     # "excel_file" | "csv_file" | "postgresql"
    dataset_id: str
    table_name: str                      # DuckDB table used
    sql_query: str                       # exact SQL that was executed
    metric_definitions: list[MetricDefinition]
    rows_scanned: int
    rows_returned: int
    data_uploaded_at: datetime | None
    confidence: Literal["verified", "warning", "unverified"]
    warnings: list[str]                  # any data quality warnings
```

---

### Step 11.2 — Evidence builder node `agents/nodes/evidence_node.py`

```python
from datetime import datetime, timezone
from app.schemas.evidence import Evidence, MetricDefinition
from app.schemas.semantic import SemanticLayer
from app.core.database import AsyncSessionLocal
from sqlalchemy import select
from app.models.dataset import Dataset

async def evidence_node(state: dict) -> dict:
    """
    Builds the evidence/provenance record for the query answer.
    Runs after execute_node — uses state from all previous nodes.
    """
    if state.get("error"):
        evidence = Evidence(
            source_name="unknown",
            source_type="unknown",
            dataset_id=state.get("dataset_id", ""),
            table_name="",
            sql_query=state.get("generated_sql", ""),
            metric_definitions=[],
            rows_scanned=0,
            rows_returned=0,
            data_uploaded_at=None,
            confidence="unverified",
            warnings=[state.get("error", "")],
        )
        return {**state, "evidence": evidence}

    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(Dataset).where(Dataset.id == state["dataset_id"])
        )
        dataset = result.scalar_one_or_none()

    # Build metric definitions from semantic layer
    layer: SemanticLayer | None = state.get("semantic_layer_obj")
    metric_defs = []
    if layer:
        for col in layer.columns:
            if col.column_type == "metric" and col.name in state.get("relevant_columns", []):
                formula = f"{col.aggregation.upper()}({col.name})" if col.aggregation and col.aggregation != "none" else col.name
                metric_defs.append(MetricDefinition(
                    label=col.label,
                    formula=formula,
                    column=col.name,
                ))

    rows_returned = len(state.get("result_rows", []))

    # Determine confidence
    warnings = []
    confidence = "verified"

    if not state.get("sql_valid", False):
        confidence = "unverified"
        warnings.append("SQL validation failed.")

    if rows_returned == 0:
        confidence = "warning"
        warnings.append("Query returned no rows.")

    if dataset and dataset.created_at:
        age_hours = (datetime.now(timezone.utc) - dataset.created_at.replace(tzinfo=timezone.utc)).total_seconds() / 3600
        if age_hours > 24 * 7:  # older than 7 days
            if confidence == "verified":
                confidence = "warning"
            warnings.append(f"Data was uploaded {int(age_hours / 24)} days ago — may be outdated.")

    evidence = Evidence(
        source_name=dataset.original_filename if dataset else "Unknown",
        source_type=f"{dataset.file_type}_file" if dataset else "unknown",
        dataset_id=state["dataset_id"],
        table_name=f"dataset_{state['dataset_id'].replace('-', '_')}",
        sql_query=state.get("generated_sql", ""),
        metric_definitions=metric_defs,
        rows_scanned=rows_returned * 10,  # approximate (DuckDB doesn't expose this simply)
        rows_returned=rows_returned,
        data_uploaded_at=dataset.created_at if dataset else None,
        confidence=confidence,
        warnings=warnings,
    )

    return {**state, "evidence": evidence}
```

---

### Step 11.3 — Add evidence node to query agent

Update `agents/query_agent.py`:

```python
from app.agents.nodes.evidence_node import evidence_node

graph.add_node("evidence", evidence_node)
graph.add_edge("visualize", "evidence")   # runs after visualization
graph.add_edge("evidence", END)
```

---

### Step 11.4 — Update QueryResponse

```python
from app.schemas.evidence import Evidence

class QueryResponse(BaseModel):
    question: str
    sql: str | None
    rows: list[dict]
    chart_spec: ChartSpec | None
    evidence: Evidence | None
    error: str | None
```

And in the endpoint:
```python
return QueryResponse(
    ...
    evidence=final_state.get("evidence"),
)
```

---

### Step 11.5 — Frontend Evidence Panel `components/evidence/EvidencePanel.tsx`

```typescript
"use client";

import { useState } from "react";

interface MetricDef {
  label: string;
  formula: string;
  column: string;
}

interface Evidence {
  source_name: string;
  source_type: string;
  sql_query: string;
  metric_definitions: MetricDef[];
  rows_returned: number;
  data_uploaded_at: string | null;
  confidence: "verified" | "warning" | "unverified";
  warnings: string[];
}

const confidenceConfig = {
  verified: { label: "Verified ✓", color: "text-green-600 bg-green-50", border: "border-green-200" },
  warning:  { label: "Warning ⚠",  color: "text-yellow-700 bg-yellow-50", border: "border-yellow-200" },
  unverified: { label: "Unverified ✗", color: "text-red-600 bg-red-50", border: "border-red-200" },
};

export default function EvidencePanel({ evidence }: { evidence: Evidence }) {
  const [open, setOpen] = useState(false);
  const cfg = confidenceConfig[evidence.confidence];

  return (
    <div className={`mt-3 border rounded-lg ${cfg.border}`}>
      <button
        onClick={() => setOpen(!open)}
        className={`w-full text-left px-4 py-2 rounded-lg text-sm font-medium flex justify-between items-center ${cfg.color}`}
      >
        <span>Source: {evidence.source_name}</span>
        <span className="flex items-center gap-2">
          <span>{cfg.label}</span>
          <span>{open ? "▲" : "▼"}</span>
        </span>
      </button>

      {open && (
        <div className="px-4 py-3 space-y-3 text-sm border-t">
          {/* Warnings */}
          {evidence.warnings.length > 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded p-2">
              {evidence.warnings.map((w, i) => (
                <p key={i} className="text-yellow-800">⚠ {w}</p>
              ))}
            </div>
          )}

          {/* Metrics */}
          {evidence.metric_definitions.length > 0 && (
            <div>
              <p className="font-medium text-gray-700 mb-1">Metric Definitions</p>
              {evidence.metric_definitions.map((m, i) => (
                <p key={i} className="text-gray-600">
                  <span className="font-mono bg-gray-100 px-1 rounded">{m.label}</span>
                  {" = "}
                  <span className="font-mono text-blue-700">{m.formula}</span>
                </p>
              ))}
            </div>
          )}

          {/* Stats */}
          <div className="flex gap-6 text-gray-600">
            <span>Rows returned: <strong>{evidence.rows_returned}</strong></span>
            {evidence.data_uploaded_at && (
              <span>Data uploaded: <strong>{new Date(evidence.data_uploaded_at).toLocaleDateString()}</strong></span>
            )}
          </div>

          {/* SQL */}
          <div>
            <p className="font-medium text-gray-700 mb-1">SQL Query</p>
            <pre className="bg-gray-900 text-green-400 rounded p-3 text-xs overflow-x-auto">
              {evidence.sql_query}
            </pre>
          </div>
        </div>
      )}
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
  -d '{"question": "Total revenue by region", "dataset_id": "..."}'
```

Expected in response:
```json
{
  "evidence": {
    "source_name": "sales.xlsx",
    "source_type": "excel_file",
    "sql_query": "SELECT region, SUM(revenue) ...",
    "metric_definitions": [{"label": "Revenue", "formula": "SUM(revenue)", "column": "revenue"}],
    "rows_returned": 5,
    "confidence": "verified",
    "warnings": []
  }
}
```

| Check | Expected |
|---|---|
| Fresh data → confidence | `verified` |
| Old data (>7 days) → confidence | `warning` |
| Failed SQL → confidence | `unverified` |
| Warning about old data | Appears in `warnings[]` |
| Frontend EvidencePanel renders | ✅ Collapsible with SQL |

---

## 📝 Notes
- This evidence chain is one of your key competitive differentiators vs. generic "chat with data" apps.
- The frontend `EvidencePanel` can be expanded later to show a full "reasoning trace" (Step 12 adds this).
- `rows_scanned` is approximate for now — DuckDB EXPLAIN output can give exact numbers in a future step.
- In STEP-12, when the full supervisor agent runs, the evidence will include which agent made each decision.
