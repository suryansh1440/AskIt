# FUTURE FEATURES — What Is Not in STEP-01 to STEP-16

> This document lists every feature, capability, and architectural upgrade that is
> intentionally **not included** in the current 16 steps, and explains how each
> one can be added without breaking what is already built.
>
> Think of this as your product backlog — organized by category.

---

## How to Read This File

Each feature entry has:
- **What it is** — plain explanation
- **Why it matters** — business/product value
- **Where it plugs in** — which existing step/file it extends
- **Effort** — rough estimate (S = small, M = medium, L = large)

---

## 1. Data Sources & Connectors

### 1.1 — Google Sheets Connector
**What:** Connect a Google Sheet directly via OAuth.
**Why:** Most small teams use Google Sheets for their data.
**Plugs into:** `connectors/` — create `GoogleSheetsConnector(DataSourceConnector)`
**Effort:** M

### 1.2 — Snowflake Connector
**What:** Connect to a Snowflake data warehouse.
**Why:** Common in mid-to-large enterprise.
**Plugs into:** `connectors/snowflake.py` + `DataSourceType` enum
**Effort:** M

### 1.3 — BigQuery Connector
**What:** Google BigQuery connection.
**Plugs into:** `connectors/bigquery.py`
**Effort:** M

### 1.4 — AWS S3 / Parquet Files Connector
**What:** Query Parquet files directly from S3 without uploading to the platform.
**Why:** Many data teams store data in S3 data lakes.
**Plugs into:** DuckDB has native S3 extension — minimal code change
**Effort:** S

### 1.5 — SQLite Connector
**What:** Upload a `.sqlite` or `.db` file.
**Plugs into:** `connectors/sqlite.py`
**Effort:** S

### 1.6 — Microsoft SQL Server Connector
**Plugs into:** `connectors/mssql.py` using `aioodbc`
**Effort:** M

### 1.7 — Databricks / Spark Connector
**Plugs into:** `connectors/databricks.py`
**Effort:** L

### 1.8 — JSON File Upload
**What:** Upload a `.json` file (nested or flat).
**Plugs into:** `connectors/json_connector.py`
**Effort:** S

### 1.9 — Multi-Sheet Excel Support
**What:** Currently only reads the first sheet. Add sheet picker UI.
**Plugs into:** `ExcelConnector.read()` — extend to return multiple DataFrames
**Effort:** S

---

## 2. Ingestion & Data Processing

### 2.1 — Large File Streaming Ingestion (>1 GB)
**What:** Current approach loads the whole file into memory.
For files >500 MB, switch to Polars lazy/streaming mode automatically.
**Why:** Needed for production-scale uploads.
**Plugs into:** `services/ingestion_service.py` — detect file size and use `pl.scan_csv()` instead of `pl.read_csv()`
**Effort:** M

### 2.2 — Dataset Versioning
**What:** When a user re-uploads a file with the same name, keep old versions.
Each version gets its own Parquet + schema + semantic layer.
**Why:** "Why did this number change between Monday and Friday?"
**Plugs into:** Add `version: int` to `Dataset` model. `DatasetRepository.create()` increments version.
**Effort:** M

### 2.3 — Incremental / Append Upload
**What:** Upload additional rows to an existing dataset without re-processing everything.
**Plugs into:** New `PATCH /datasets/{id}/append` endpoint + ingestion worker
**Effort:** L

### 2.4 — Data Deduplication
**What:** Automatically remove duplicate rows during ingestion.
**Plugs into:** `IngestionService.ingest()` — add `df = df.unique()` step with user confirmation
**Effort:** S

### 2.5 — Automatic Type Correction
**What:** Detect columns that look like dates but are stored as strings. Auto-convert.
**Plugs into:** `ExcelConnector._clean()` / `CSVConnector._clean()`
**Effort:** S

### 2.6 — PII Detection
**What:** During profiling, flag columns likely containing personal data (email, phone, SSN, name).
**Why:** GDPR/compliance — user should know which columns contain personal data.
**Plugs into:** `analysis/profiler.py` — add `is_pii` flag to `ColumnProfile`
**Effort:** M (use regex heuristics first, then a small classifier)

---

## 3. Semantic Layer & Schema Intelligence

### 3.1 — AI-Assisted Semantic Layer Generation
**What:** Current semantic layer uses heuristics only. Add an optional LLM call to write richer descriptions.
**Why:** Better descriptions → better SQL generation
**Plugs into:** `SemanticLayerGenerator.generate()` — add optional LLM enrichment after heuristic pass
**Effort:** S

### 3.2 — Synonym Dictionary
**What:** Let users define that "sales" = "revenue", "buyer" = "customer".
**Why:** Users ask in their own language, not the column name language.
**Plugs into:** New `SynonymEntry` model + stored in semantic layer JSON
**Effort:** S

### 3.3 — Cross-Dataset Relationships
**What:** User defines that `orders.customer_id` = `customers.id`.
The query agent can then auto-JOIN across datasets.
**Why:** Real-world analysis almost always needs joins.
**Plugs into:** New `DatasetRelationship` model. Schema node fetches related datasets.
**Effort:** L

### 3.4 — Automatic Relationship Detection
**What:** After ingestion, AI automatically proposes likely join columns between datasets.
**Plugs into:** New ingestion step after schema embedding
**Effort:** M

### 3.5 — Business Metric Library
**What:** User defines reusable metrics: `Revenue = SUM(net_amt)`, `Churn Rate = ...`.
Any question can reference these by name.
**Plugs into:** New `MetricDefinition` model. Semantic layer references metric IDs.
**Effort:** M

---

## 4. Query Intelligence & AI Agents
    
### 4.1 — Multi-Turn Conversation Memory `[COMPLETED]`
**What:** The AI remembers previous questions in the same conversation.
"What about last year?" refers to whatever was asked before.
**Why:** Natural conversation flow.
**Plugs into:** `QueryState` — add `conversation_history: list[dict]`. Pass last N messages to SQL gen node.
**Effort:** M

### 4.2 — SQL Self-Correction / Retry `[COMPLETED]`
**What:** If SQL execution fails (e.g., column not found, syntax error, grouping mismatch), the agent automatically retries with the exact database error as context.
**Plugs into:** LangGraph conditional edge `execute` → `sql_gen` (up to 2 retry attempts). Automatically feeds failed query and execution error back into `sql_gen_node` prompt for iterative self-healing.
**Effort:** S

### 4.3 — Query Decomposition for Complex Questions
**What:** Break complex questions into sub-questions, execute each, combine results.
Example: "Compare Q3 vs Q4 revenue by region" → 2 SQL queries → combined answer.
**Why:** Based on DIN-SQL research — step-by-step is more accurate.
**Plugs into:** New `PlannerNode` before schema retrieval
**Effort:** L

### 4.4 — Value-Level Retrieval (BIRD-inspired)
**What:** Search actual data values, not just column names.
Example: User says "Apple" → search DB values → find `customer_name = "Apple Inc."`.
**Plugs into:** New `ValueRetrievalService` with separate pgvector index for data samples
**Effort:** L

### 4.5 — Query Caching
**What:** Same semantic question + same dataset version = return cached result.
**Why:** Reduce LLM calls, reduce DB load, reduce latency.
**Plugs into:** Redis. Hash = `(semantic_question, dataset_id, dataset_version)`. Check before running agent.
**Effort:** M

### 4.6 — Model Routing (Cheap vs Smart)
**What:** Route simple questions to `gpt-4o-mini`, complex to `gpt-4o`.
**Why:** Cost optimization — simple aggregations don't need the expensive model.
**Plugs into:** `supervisor_node` adds `model_tier: "fast" | "smart"` to plan. SQL gen node reads it.
**Effort:** S

### 4.7 — Local LLM Support (Ollama)
**What:** Use a locally running model via Ollama instead of OpenAI.
**Why:** Privacy — some users cannot send data to cloud LLMs.
**Plugs into:** `EmbeddingProvider` + `ChatOpenAI` → swap for `OllamaEmbeddingProvider` + `ChatOllama`
**Effort:** S (architecture already supports it via abstraction)

### 4.8 — Ambiguity Detection & Clarification Loop
**What:** When a question is ambiguous, ask the user to clarify before generating SQL.
"Revenue" could mean gross or net — ask which one.
**Plugs into:** `supervisor_node` already has `clarification_needed` flag. Add a UI flow for it.
**Effort:** M

### 4.9 — Verified Query Store (Few-Shot Examples)
**What:** When a query is marked as verified, store it as a few-shot example.
Future similar questions retrieve these examples first.
**Why:** DAIL-SQL shows example selection dramatically improves accuracy.
**Plugs into:** New `VerifiedQuery` model. `schema_node` retrieves relevant examples via pgvector.
**Effort:** M

### 4.10 — Python Sandbox for Advanced Analysis
**What:** For questions like "detect anomalies" or "forecast next quarter", run Python (Polars, scikit-learn) in a sandboxed environment.
**Why:** SQL alone can't do time-series forecasting or clustering.
**Plugs into:** New `PythonSandboxNode` in LangGraph. Uses Docker/Pyodide/WASM as sandbox.
**Effort:** L

---

## 5. Statistical Analysis & Insights

### 5.1 — Trend Detection
**What:** Automatically detect if a metric is going up, down, or flat over time.
**Plugs into:** `analysis/statistics.py` — new `detect_trend(series)` function called by `AnalysisNode`
**Effort:** S

### 5.2 — Anomaly Detection
**What:** Find data points that are statistical outliers (z-score, IQR method).
**Plugs into:** `analysis/anomaly.py` — called by analysis agent when `query_type = "anomaly"`
**Effort:** M

### 5.3 — Period-over-Period Comparison
**What:** "Compare this month vs last month" — auto-calculate % change.
**Plugs into:** `AnalysisNode` — detect time-based comparison questions and generate two SQL queries
**Effort:** M

### 5.4 — Forecasting
**What:** Basic time-series forecast (linear regression, moving average).
**Plugs into:** `analysis/forecasting.py` — uses `statsmodels` or `scikit-learn`
**Effort:** M

### 5.5 — Correlation Analysis
**What:** "What correlates with revenue?" — find which columns are statistically correlated.
**Plugs into:** `analysis/statistics.py` — `correlation_matrix()` function
**Effort:** S

### 5.6 — Cohort Analysis
**What:** Group users by acquisition date and track their behavior over time.
**Plugs into:** New `CohortAnalysisSkill` in the analysis layer
**Effort:** M

### 5.7 — Funnel Analysis
**What:** Track step-by-step conversion rates.
**Plugs into:** New `FunnelAnalysisSkill`
**Effort:** M

---

## 6. Visualization

### 6.1 — Geospatial / Map Charts
**What:** Choropleth maps, point maps for data with country/city/lat-lon columns.
**Plugs into:** `VisualizationNode` — new `map` chart type. Frontend uses MapLibre GL JS.
**Effort:** M

### 6.2 — 3D Globe Visualization
**What:** 3D rotating globe with data points (for global datasets).
**Plugs into:** Frontend uses CesiumJS or deck.gl. New `globe` chart type in `ChartSpec`.
**Effort:** L

### 6.3 — Heatmap
**What:** 2D heatmap for comparing two categorical dimensions.
**Plugs into:** New `heatmap` chart type in `ChartSpec`. ECharts supports this natively.
**Effort:** S

### 6.4 — Sankey / Flow Diagram
**What:** Visualize flows (e.g., customer journey, revenue attribution).
**Plugs into:** New `sankey` chart type. ECharts supports natively.
**Effort:** S

### 6.5 — Treemap
**What:** Hierarchical data visualization.
**Plugs into:** New `treemap` chart type.
**Effort:** S

### 6.6 — User-Customizable Charts
**What:** After a chart renders, user can change chart type, axes, colors without re-querying.
**Plugs into:** Frontend `ChartRenderer` — add a toolbar with chart type picker
**Effort:** M

### 6.7 — Chart Export (PNG / SVG / CSV) `[COMPLETED]`
**What:** Export any chart as high-resolution image (PNG / SVG) or export the underlying query dataset as CSV / clipboard TSV.
**Plugs into:** Frontend `ChartRenderer.tsx` — added unified Export dropdown menu (Export CSV, Download PNG, Download SVG, Copy Table Data) plus quick "Download CSV" link in table footer.
**Effort:** S

---

## 7. Document Intelligence (PDF / DOCX)

### 7.1 — PDF Upload & Processing
**What:** Upload PDFs, extract text + tables, chunk and embed for RAG.
**Plugs into:** New `PDFConnector(DataSourceConnector)`. Uses `pdfplumber` or `pypdf`.
**Effort:** M

### 7.2 — DOCX / Word Document Support
**What:** Upload Word documents, extract content for RAG.
**Plugs into:** New `DOCXConnector`. Uses `python-docx`.
**Effort:** S

### 7.3 — Document RAG Agent
**What:** A separate agent that answers questions from uploaded documents.
**Plugs into:** New LangGraph node `DocumentRAGNode`. Parallel to the SQL path.
**Effort:** L

### 7.4 — Cross-Source Reasoning
**What:** Combine SQL query results + document RAG in a single answer.
Example: "Which regions underperformed and what did the Q3 report say about it?"
**Plugs into:** Supervisor routes to both SQL and Document agents, then a `MergeNode` combines answers.
**Effort:** L

### 7.5 — Table Extraction from PDFs
**What:** Extract structured tables from PDFs and make them queryable like a dataset.
**Plugs into:** `PDFConnector` — use `camelot` or `pdfplumber` table extraction
**Effort:** M

---

## 8. Proactive & Autonomous Features

### 8.1 — Scheduled Insights (Monitors)
**What:** User sets up: "Every Monday, check if revenue fell more than 10% and explain why."
AI runs automatically and sends a report.
**Plugs into:** New `Monitor` model + Celery beat scheduler. Runs full agent pipeline on schedule.
**Effort:** L

### 8.2 — Anomaly Alerts
**What:** Automatically detect anomalies in connected databases and notify the user.
**Plugs into:** Scheduled Celery task runs `AnomalyDetection` on key metrics daily.
**Effort:** L

### 8.3 — Proactive "Continue Analysis" Suggestions
**What:** After answering, the AI suggests the next logical question.
"Revenue dropped 14%. Would you like me to: [Find cause] [Compare regions] [Forecast Q4]?"
**Plugs into:** New `SuggestionsNode` after `evidence_node`. Returns 3 follow-up questions.
**Effort:** S

### 8.4 — Automated Report Generation
**What:** "Generate a weekly sales report" → produces a full PDF/HTML report with charts.
**Plugs into:** New `ReportGeneratorService`. Uses `weasyprint` or `reportlab` for PDF.
**Effort:** L

---

## 9. Team & Collaboration

### 9.1 — Organizations / Multi-Tenancy
**What:** Users belong to organizations. Datasets are shared within an org.
**Plugs into:** Add `Organization` model. Add `org_id` to `Dataset`, `Conversation`, etc.
**Effort:** L

### 9.2 — Shared Workspaces
**What:** Multiple users can see the same datasets and conversation history.
**Plugs into:** `Conversation` gets a `workspace_id` instead of just `user_id`.
**Effort:** M

### 9.3 — Role-Based Access Control (RBAC)
**What:** Admin / Analyst / Viewer roles within an organization.
**Plugs into:** New `Role` + `Permission` models. Middleware checks role before each endpoint.
**Effort:** L

### 9.4 — Saved Queries / Reports
**What:** Users can save a query and its result for future reference.
**Plugs into:** New `SavedQuery` model. New `POST /saved-queries` endpoint.
**Effort:** S

### 9.5 — Pinned Charts / Dashboard
**What:** Users can pin charts to a personal dashboard view.
**Plugs into:** New `Dashboard` + `DashboardWidget` models. New dashboard page in Next.js.
**Effort:** M

### 9.6 — Comments on Answers
**What:** Team members can leave comments on an AI answer ("This doesn't look right").
**Plugs into:** New `MessageComment` model.
**Effort:** S

---

## 10. Institutional Memory

### 10.1 — Business Term Corrections
**What:** When a user corrects the AI ("We define active customer as 90 days, not 30"), that correction is permanently saved.
**Why:** The AI learns the organization's definitions over time.
**Plugs into:** New `BusinessTermCorrection` model. Loaded into `schema_node` as context.
**Effort:** M

### 10.2 — Feedback on Answers (Thumbs Up/Down)
**What:** User marks an answer as correct or incorrect.
**Plugs into:** New `MessageFeedback` model. Negative feedback triggers re-run or logs for improvement.
**Effort:** S

### 10.3 — AI Training from Verified Queries
**What:** Verified + thumbs-up queries become few-shot examples for future queries.
**Plugs into:** `VerifiedQueryStore` (from 4.9 above). `schema_node` retrieves similar examples.
**Effort:** M

---

## 11. Security & Enterprise

### 11.1 — Row-Level Security
**What:** User A can only see rows where `region = 'North'`. Enforced at query time.
**Plugs into:** New `RowLevelPolicy` model. `execute_node` adds WHERE clause based on policy.
**Effort:** L

### 11.2 — SSO / SAML / OAuth Login
**What:** Log in with Google, Microsoft, or company SSO.
**Plugs into:** Replace JWT-only auth with `authlib` / `python-social-auth`. Frontend uses NextAuth.js.
**Effort:** M

### 11.3 — API Keys for Programmatic Access
**What:** Users generate API keys to query AskIt from their own code/scripts.
**Plugs into:** New `APIKey` model. New auth dependency that accepts Bearer API key.
**Effort:** S

### 11.4 — Data Masking / Anonymization
**What:** Mask sensitive column values in query results (e.g., show `****5678` for card numbers).
**Plugs into:** New `DataMaskingService` post-processes result rows before returning.
**Effort:** M

### 11.5 — Bring Your Own Key (BYOK)
**What:** Enterprise customers supply their own OpenAI API key.
**Plugs into:** Store `openai_api_key` per organization (encrypted). `LLMProvider` uses org key if set.
**Effort:** S

### 11.6 — VPC / Private Deployment Support
**What:** Docker Compose → Kubernetes Helm chart for on-premise deployment.
**Plugs into:** New `k8s/` folder with Helm charts for all services.
**Effort:** L

---

## 12. Observability & Evaluation

### 12.1 — LangSmith Integration (Agent Tracing) `[COMPLETED]`
**What:** Every LangGraph run is traced in LangSmith for debugging and evaluation.
**Plugs into:** Configured in `app/config.py` and `conversations.py`. Add `LANGCHAIN_TRACING_V2=true` and `LANGCHAIN_API_KEY` to `.env`. Automatic run naming, tags (`askit`, `async_query`, `sync_query`, `target:db/file`), and metadata (`job_id`, `conversation_id`, `user_id`, `dataset_id`, `source_id`).
**Effort:** S

### 12.2 — SQL Accuracy Evaluation Suite
**What:** A test dataset of questions with expected SQL/results. Run after every agent change.
**Why:** Research shows agent performance degrades as schema gets complex.
**Plugs into:** New `evaluation/` folder. `pytest` suite with golden test cases.
**Effort:** M

### 12.3 — Hallucination Detection
**What:** After SQL execution, check if the AI's natural language answer actually matches the data.
**Plugs into:** New `HallucinationCheckNode` after `AnalysisNode`. Compares claim to actual numbers.
**Effort:** M

### 12.4 — Latency + Cost Tracking
**What:** Track per-query LLM token usage and cost. Show users how much each query costs.
**Plugs into:** `AuditLog` model — add `llm_tokens_used: int` and `estimated_cost_usd: float`.
**Effort:** S

### 12.5 — OpenTelemetry Tracing
**What:** Distributed tracing across FastAPI + Celery + LangGraph.
**Plugs into:** Add `opentelemetry-sdk` + instrument FastAPI and Celery.
**Effort:** M

---

## 13. Scale & Performance

### 13.1 — ClickHouse for Large Datasets
**What:** For datasets with hundreds of millions of rows, move from DuckDB to ClickHouse.
**Why:** ClickHouse is purpose-built for OLAP at massive scale.
**Plugs into:** New `ClickHouseEngine` implementing the same interface as `DuckDBEngine`. Switch when dataset > threshold.
**Effort:** L

### 13.2 — Redis-Based Socket.IO Adapter (Multi-Worker)
**What:** When running multiple backend instances, Socket.IO events must broadcast via Redis pub/sub.
**Plugs into:** Add `python-socketio[redis]` + set `REDIS_URL` in `AsyncServer` constructor. No frontend changes.
**Effort:** S

### 13.3 — Embedding Cache
**What:** Cache embeddings for schema/queries in Redis so the same text is never re-embedded.
**Plugs into:** Wrap `embedding_provider.embed()` with Redis cache check.
**Effort:** S

### 13.4 — Horizontal Agent Worker Scaling
**What:** Run multiple Celery workers for parallel ingestion and analysis.
**Plugs into:** Already supported — just `docker-compose scale worker=5`.
**Effort:** S

### 13.5 — DuckDB → MinIO Direct Query (S3 Extension)
**What:** DuckDB reads Parquet directly from MinIO using S3 extension — no temp files.
**Plugs into:** `DuckDBEngine.__init__()` — configure `httpfs` and S3 settings.
**Effort:** S

---

## 14. Frontend / UX Enhancements

### 14.1 — Semantic Layer Editor UI
**What:** A visual UI where users can review and edit auto-generated column classifications.
**Plugs into:** New `/workspace/[id]/schema` page. Calls `PUT /datasets/{id}/semantic-layer`.
**Effort:** M

### 14.2 — "Why?" Button on Every Chart
**What:** Click "Why?" on any chart → AI automatically investigates the cause.
**Plugs into:** Frontend sends a new query: `"Why is [x] [value]?"`. Runs full agent.
**Effort:** S

### 14.3 — Dark Mode `[COMPLETED]`
**What:** Comprehensive system-wide dark mode with WCAG AAA high-contrast obsidian & emerald palette.
**Plugs into:** Tailwind CSS v4 `@custom-variant dark (&:where(.dark, .dark *));`, persistent `ThemeProvider` + `ThemeToggle` component, zero-FOUT anti-flash inline script. Fully implemented across Landing page, Auth flow, Dashboard, Workspace, Chat conversations, SQL inspector, Data Profiler, Semantic Dictionary, ECharts dynamic theme switching, and all Modals.
**Effort:** S

### 14.4 — Mobile-Responsive Layout
**Plugs into:** Existing Tailwind CSS. Adjust sidebar for smaller screens.
**Effort:** S

### 14.5 — Keyboard Shortcuts
**What:** `Ctrl+K` to focus query input, `Ctrl+Enter` to submit.
**Plugs into:** `useEffect` with `keydown` listener in `WorkspacePage`.
**Effort:** S

### 14.6 — Query History Panel
**What:** See all previous questions and their answers in the current session.
**Plugs into:** Already stored in `messages` state. Just add a collapsible history panel.
**Effort:** S

### 14.7 — Shareable Answer Links
**What:** Share a specific answer (chart + evidence) via a public link.
**Plugs into:** New `SharedAnswer` model with a random token. New public route `/share/{token}`.
**Effort:** M

### 14.8 — Drag-and-Drop File Upload
**What:** Drag a file onto the workspace instead of clicking upload.
**Plugs into:** `DatasetSidebar` — add `react-dropzone`.
**Effort:** S

---

## 15. Domain-Specific Agents

### 15.1 — Finance Analyst Agent
**What:** Pre-configured agent with finance metrics (Revenue, Gross Margin, CAC, LTV, MoM growth).
**Plugs into:** Agent knows specific metric definitions and best-practice chart types for finance.
**Effort:** M

### 15.2 — Marketing Analyst Agent
**What:** Pre-configured for funnel analysis, campaign ROI, customer acquisition.
**Plugs into:** New domain agent with marketing-specific skills.
**Effort:** M

### 15.3 — HR Analytics Agent
**What:** Headcount, attrition, hiring pipeline analysis.
**Plugs into:** New domain agent.
**Effort:** M

### 15.4 — Operations / Supply Chain Agent
**What:** Inventory, shipment, delivery time analysis.
**Plugs into:** New domain agent.
**Effort:** M

---

## Priority Recommendation

If you finish STEP-01 to STEP-16 and want to know what to build next, here is the suggested order:

| Priority | Feature | Why |
|---|---|---|
| 🔴 High | Multi-turn conversation memory (4.1) | Makes the product usable day-to-day |
| 🔴 High | SQL self-correction / retry (4.2) | Dramatically improves success rate |
| 🔴 High | Query caching (4.5) | Cuts cost and latency |
| 🟡 Medium | Cross-dataset relationships (3.3) | Enables real-world multi-table analysis |
| 🟡 Medium | Verified query store / few-shot (4.9) | Improves accuracy over time |
| 🟡 Medium | Python sandbox (4.10) | Unlocks forecasting and anomaly detection |
| 🟡 Medium | Organizations / RBAC (9.1, 9.3) | Required for team use |
| 🟡 Medium | Scheduled insights (8.1) | Differentiator vs competitors |
| 🟢 When ready | PDF/DOCX support (7.1–7.5) | Opens new use cases |
| 🟢 When ready | ClickHouse (13.1) | Only needed at scale |
| 🟢 When ready | SSO / SAML (11.2) | Required for enterprise sales |
