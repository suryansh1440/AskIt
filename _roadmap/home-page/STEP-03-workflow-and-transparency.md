# STEP 03 — 3-Step Workflow & Legacy BI Comparison

## Objective
Provide an intuitive visual explanation of how a user goes from raw data to verified insights in 3 easy steps, followed by a crisp comparison matrix contrasting AskIt with Traditional BI dashboards and generic AI chatbots.

---

## 1. 3-Step Visual Workflow ("How It Works")

```
┌─────────────────────────┐    ┌─────────────────────────┐    ┌─────────────────────────┐
│ Step 01: Connect & Index│ ── │ Step 02: Ask Naturally  │ ── │ Step 03: Verify & Act   │
│ - Upload CSV / Excel    │    │ - Plain English query   │    │ - Interactive ECharts   │
│ - Connect Postgres / DB │    │ - Multi-table SQL join  │    │ - Verifiable audit trail│
└─────────────────────────┘    └─────────────────────────┘    └─────────────────────────┘
```

### Interactive Workflow Component: `WorkflowStepper.tsx`
- **Step 1 — Connect & Ingest**:
  - *Subtitle*: "Zero ETL pipeline."
  - *Details*: Drag & drop any `.xlsx` or `.csv` file or provide database credentials. AskIt indexes tables, infers column types, and provisions an isolated analytical schema in seconds.
- **Step 2 — Inquire in Natural Language**:
  - *Subtitle*: "Ask like you speak to a data partner."
  - *Details*: Ask simple metrics (*"How many active users?"*), complex comparisons (*"Compare Q2 vs Q3 revenue across regions"*), or broad overviews (*"What data is stored here?"*).
- **Step 3 — Inspect, Visualize & Export**:
  - *Subtitle*: "Certainty over speculation."
  - *Details*: Get interactive Apache ECharts visualizations (bar, line, pie, scatter), examine generated SQL, and verify exact rows scanned with audit provenance.

---

## 2. Comparison Matrix: Traditional BI vs. Generic AI vs. AskIt

A clear, high-contrast comparison table highlighting why AskIt is uniquely suited for data teams:

| Capability | Legacy BI Tools (Tableau, PowerBI) | Generic AI Chatbots (ChatGPT) | AskIt Platform |
| :--- | :--- | :--- | :--- |
| **Setup & Modeling** | Weeks of data pipelines & cube modeling | Upload file, but limits dataset size | **Instant upload & live DB connection in seconds** |
| **Query Flexibility** | Must write complex SQL / DAX or use static filters | Freeform questions, but prone to math hallucinations | **Natural language compiled into verified dialect SQL** |
| **Calculation Certainty**| Deterministic, but rigid and inflexible | Untrustworthy (hallucinates calculations) | **100% Deterministic execution on DuckDB & PostgreSQL** |
| **Interactive Charts** | Pre-built dashboard widgets only | Static images or basic text output | **Dynamic Apache ECharts with live Chart ↔ Table toggle** |
| **Audit & Governance** | Heavy administrative overhead | Zero provenance (black box) | **Immutable audit logs, AST guardrails & evidence drawer** |

---

## 3. Files to Create / Modify

1. `frontend/src/components/home/WorkflowStepper.tsx`: Interactive 3-step timeline with active step highlight and visual preview.
2. `frontend/src/components/home/ComparisonSection.tsx`: Clean comparison table with checkmarks (`CheckCircle2`) and warning icons (`XCircle`).
3. `frontend/src/app/page.tsx`: Integrate workflow and comparison sections.
