# AskIt — AI Data Intelligence Platform
## Project Roadmap

> **What is AskIt?**
> An AI-native analytics platform where users connect their data (Excel, CSV, databases),
> ask questions in plain English, and get back verified answers with charts, tables, and evidence.

---

## Quick Summary of the Architecture

```
User Question (Natural Language)
         ↓
   Understanding Layer  (intent, entities, filters)
         ↓
   Data Intelligence   (semantic layer + schema retrieval)
         ↓
   Query Engine        (Text-to-SQL → DuckDB / PostgreSQL)
         ↓
   Analysis Engine     (stats, trends, anomalies)
         ↓
   Visualization Agent (bar, line, pie, map, 3D)
         ↓
   Verification Layer  (SQL check, result sanity)
         ↓
   Answer + Evidence   (chart + table + source + SQL)
```

---

## Tech Stack (MVP → Scale)

| Layer | Technology |
|---|---|
| Frontend | Next.js + TypeScript |
| State Management | Zustand |
| UI | Tailwind CSS + shadcn/ui |
| Charts | ECharts / Recharts |
| Backend API | FastAPI (Python) |
| AI / Agents | LangGraph + LangChain |
| File Analytics | DuckDB + Polars |
| Metadata DB | PostgreSQL + pgvector |
| Cache | Redis |
| File Storage | S3 / MinIO |
| Realtime | Socket.IO |
| Background Jobs | Celery |

---

## Phases Overview

| Phase | What You Build | Steps |
|---|---|---|
| **Phase 1** | Project foundation + Auth | STEP-01 → STEP-03 |
| **Phase 2** | File upload + Data profiling | STEP-04 → STEP-06 |
| **Phase 3** | Natural language → Query | STEP-07 → STEP-09 |
| **Phase 4** | Visualization + Evidence | STEP-10 → STEP-11 |
| **Phase 5** | LangGraph Agents + Socket.IO | STEP-12 → STEP-14 |
| **Phase 6** | Database connectors | STEP-15 → STEP-16 |
| **Phase 7** | Advanced analysis + PDFs | STEP-17+ |

---

## How to Read Each Step File

Every step file has these sections:

```
## ✅ Previous Progress   — what is already done
## 🎯 Goal               — what this step achieves
## 📐 Design (OOP)       — classes/interfaces you will create
## 📁 Files to Create    — exact file paths
## 🔨 Implementation     — code and instructions
## ✔️ Verification       — how to know it works
```

---

## SOLID Principles Applied

- **S** — Each class/module does ONE thing (e.g., `ExcelConnector` only reads Excel)
- **O** — Add new connectors without changing existing ones (extend, not modify)
- **L** — Any connector can replace the base `DataSourceConnector`
- **I** — Small focused interfaces (`Connectable`, `Profilable`, `Queryable`)
- **D** — Agents depend on abstractions, not concrete implementations

---

## Step Files

| File | Description |
|---|---|
| STEP-01-project-setup.md | Project structure + Docker + environment |
| STEP-02-backend-auth.md | FastAPI + PostgreSQL + JWT Auth |
| STEP-03-frontend-auth.md | Next.js + Auth UI (Login/Register) |
| STEP-04-file-upload.md | File upload API + S3/MinIO storage |
| STEP-05-data-ingestion.md | Excel/CSV connector + Parquet conversion |
| STEP-06-data-profiling.md | Auto data profiling (nulls, types, stats) |
| STEP-07-semantic-layer.md | Auto semantic layer (metrics, dimensions) |
| STEP-08-schema-retrieval.md | Schema RAG (pgvector embeddings) |
| STEP-09-text-to-sql.md | Text-to-SQL agent (LangGraph) |
| STEP-10-visualization.md | Visualization agent + chart specs |
| STEP-11-evidence.md | Evidence/provenance for every answer |
| STEP-12-langgraph-supervisor.md | Full LangGraph multi-agent supervisor |
| STEP-13-socketio.md | Socket.IO realtime progress events |
| STEP-14-frontend-workspace.md | Frontend workspace + chat + charts |
| STEP-15-db-connectors.md | PostgreSQL + MySQL connectors |
| STEP-16-sql-security.md | SQL guard + permissions + audit log |
