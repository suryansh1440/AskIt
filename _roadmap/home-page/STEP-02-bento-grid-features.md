# STEP 02 — Modern Bento Grid Feature Showcase (21st.dev Style)

## Objective
Create an asymmetric, visually rich 4-card Bento Grid showcasing the core technical pillars of AskIt. Each card features subtle hover lighting, micro-interactions, and clear technical graphics instead of long paragraphs.

---

## 1. Bento Grid Architecture (Asymmetric 3-Column / 2-Row Layout)

```
┌───────────────────────────────────────────────┬───────────────────────────────┐
│ Card 1 (Col-Span 2 / Large):                  │ Card 2 (Col-Span 1 / Medium): │
│ Universal Hybrid Data Ingestion               │ Multi-Agent LangGraph Engine  │
│ - Spreadsheets (.csv, .xlsx) → DuckDB Parquet │ - 7 Specialized Agent Nodes   │
│ - Live Database Connections (Postgres, MySQL) │ - Real-Time Socket.IO Stepper │
│ [Interactive Visual: Animated File Drop & DB] │ [Visual: Pulsing Node Graph]  │
├───────────────────────────────┬───────────────┴───────────────────────────────┤
│ Card 3 (Col-Span 1 / Medium): │ Card 4 (Col-Span 2 / Large):                  │
│ Dialect SQL & AST Guardrails  │ Verifiable Audit Trail & Provenance           │
│ - Read-only AST validation    │ - Metric formula definitions                  │
│ - Engine dialect optimization │ - Exact rows scanned & execution latency      │
│ [Visual: Guardrail Badge + Code] [Interactive Visual: Live Evidence Badge]   │
└───────────────────────────────┴───────────────────────────────────────────────┘
```

---

## 2. Card Details & Visual Motion Components

### Card 1: Universal Hybrid Engine (Spreadsheets + Live Databases)
- **Headline**: "From Spreadsheets to Live Production Databases"
- **Description**: "Ingest Excel and CSV files into sub-second DuckDB columnar tables, or connect PostgreSQL and MySQL databases with zero configuration and read-only isolation."
- **Interactive Visual**:
  - Interactive file pill (`sales_q3.xlsx • 14,200 rows`) and live database card (`PostgreSQL • askit_db`) with a pulsing green connection indicator.

### Card 2: Multi-Agent LangGraph Orchestrator
- **Headline**: "Multi-Agent Analytical Supervisor"
- **Description**: "Instead of a single brittle LLM prompt, AskIt orchestrates a LangGraph state machine with dedicated intent, schema, generation, analysis, and validation nodes."
- **Interactive Visual**:
  - Mini visual node tree (`Router → Supervisor → Schema → SQL → Execute → Narrative`) with a subtle animated gradient pulse flowing through the stages.

### Card 3: Dialect-Aware SQL & Security Guardrails
- **Headline**: "Deterministic, Injection-Safe SQL"
- **Description**: "Abstract Syntax Tree (AST) validation blocks destructive queries (`DROP`, `DELETE`, `ALTER`) while optimizing syntax for PostgreSQL, MySQL, and DuckDB."
- **Interactive Visual**:
  - Sleek dark syntax snippet with a green `AST Validated • Read-Only` security shield.

### Card 4: Audit Trail & Statistical Provenance
- **Headline**: "Zero Hallucinations. 100% Verifiable Evidence."
- **Description**: "Every metric cites the exact SQL executed, execution time in milliseconds, source data version, and confidence score. Expandable evidence behind every answer."
- **Interactive Visual**:
  - Realistic evidence preview chip showing:
    - `Latency: 38ms`
    - `Rows Scanned: 14,200`
    - `Confidence: Verified`

---

## 3. Files to Create / Modify

1. `frontend/src/components/home/BentoGrid.tsx`: Modern asymmetric grid container with responsive layout (`grid-cols-1 md:grid-cols-3`).
2. `frontend/src/components/home/BentoCard.tsx`: Reusable bento card component with hover border effects, subtle shadows, and tokenized typography.
3. `frontend/src/app/page.tsx`: Integrate `BentoGrid`.
