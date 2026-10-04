# Multi-Turn Conversation Memory & Context Optimization

## Executive Summary
This document outlines the architectural plan to implement **Feature 4.1: Multi-Turn Conversation Memory** in AskIt. 

When a user asks a follow-up question such as *"What about last year?"* or *"Break that down by region"*, the AI must understand the context from previous turns without suffering from **token explosion**, **context degradation ("Lost in the Middle")**, or **stale data hallucinations**.

---

## 1. How Production AI Systems Implement Multi-Turn Memory

### How ChatGPT (General Chat) Works
In standard conversational ChatGPT:
- Every turn, the client sends an array of `messages: [{ role: "user", content: "..." }, { role: "assistant", content: "..." }]`.
- For text chat, messages are lightweight (50–200 words each). A 10-turn conversation is only ~2,000–3,000 tokens.
- When conversations grow long, ChatGPT uses **sliding window truncation** (keeping the system prompt + recent $N$ messages) and **background conversation summarization** (compressing earlier dialogue into a compact paragraph).

### How ChatGPT Advanced Data Analysis & Production Text-to-SQL (Snowflake Cortex, Databricks Genie) Work
Data analytics is fundamentally different from text chat:
1. **The Data Table Problem**: In analytics, an assistant response contains SQL queries, analytical narratives, and **hundreds of raw data rows**.
2. **The Naive Mistake**: If you pass the raw previous assistant messages (including data rows and JSON chart configs) back into the prompt, a 3-turn chat consumes **over 12,000 tokens**!
3. **The Solution**: Production Text-to-SQL systems use **Query Decontextualization (Query Rewriting)** and **Compact Working Memory**:

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                      NAIVE APPROACH (FAILS IN PRODUCTION)                       │
│                                                                                 │
│  Turn 1: User Question + Schema RAG Context                                     │
│  Turn 1 Output: SQL + 100 Data Rows + EChart JSON + Narrative (4,500 tokens)   │
│                                                                                 │
│  Turn 2: "What about last year?"                                                │
│  Prompt includes: Turn 1 Full Output + Turn 2 Question + Schema Context         │
│  Token Count: 8,500+ tokens! (Context window bloat, slow latency, high cost)   │
└─────────────────────────────────────────────────────────────────────────────────┘

                                       VS

┌─────────────────────────────────────────────────────────────────────────────────┐
│               ASKIT OPTIMIZED APPROACH (CHATGPT / CORTEX PATTERN)               │
│                                                                                 │
│  Turn 1: "Top 5 product categories by revenue in 2024"                          │
│          SQL: SELECT category, SUM(revenue) FROM sales WHERE year = 2024 ...    │
│          Summary: Electronics led revenue at $4.8M, followed by Software.       │
│                                                                                 │
│  Turn 2: "What about last year?"                                                │
│                                                                                 │
│  [Step A: Lightweight Query Rewriter (gpt-4o-mini ~60 tokens)]                  │
│  Input: Last Question ("Top 5 products in 2024") + Follow-up ("What about last  │
│         year?")                                                                 │
│  Output: "Top 5 product categories by revenue in 2023" (Decontextualized)       │
│                                                                                 │
│  [Step B: Downstream Agents Execute Clean Standalone Query]                     │
│  - Supervisor & Schema RAG only need the standalone query!                      │
│  - SQL Gen node receives the standalone query + optional previous SQL CTE.      │
│  - Token Savings: 85% to 90% reduction! Zero raw data row leakage!             │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. The Four Pillars of Context Optimization

### Pillar 1: Query Decontextualization (Coreference Resolution)
Before executing heavy schema retrieval or full agent graphs, rewrite the ambiguous follow-up into a self-contained question:
- *User Question*: `"What about last year?"`
- *Resolved Standalone Query*: `"What are the top 5 product categories by revenue in 2023?"`
- Once rewritten, downstream nodes (Schema Vector Retrieval, SQL Gen, Analysis, Visualization) operate on a clean, single-turn prompt.

### Pillar 2: Compact Working Memory (Zero Data Row Leakage)
Never pass raw `result_rows` or `chart_spec` into subsequent prompt payloads. Store a distilled memory tuple for the last $N$ turns:
```python
class CompactTurn(TypedDict):
    turn_number: int
    user_question: str
    generated_sql: Optional[str]
    brief_summary: Optional[str]  # Max 1-2 sentences of key insight
```

### Pillar 3: Sliding Window with Token Budget Hard-Cap
- Keep the last $K = 3$ turns of `CompactTurn` history.
- Enforce a strict token budget: **Maximum 600 tokens** allocated to conversation history.
- Measured dynamically with `tiktoken` (cl100k_base / o200k_base).

### Pillar 4: SQL Lineage & Drill-Down Inheritance
When a user asks to filter or segment an existing query (*"Filter that to enterprise customers"* or *"Group that by month"*):
- Pass the **immediate previous SQL query** (`previous_sql`) to `sql_gen_node`.
- The SQL generator modifies the `WHERE` clause or adds a `GROUP BY` without re-inventing table joins from scratch.

---

## 3. Token Comparison Matrix

| Approach | Tokens per Turn 1 | Tokens per Turn 2 | Tokens per Turn 3 | 5-Turn Total | Latency | Risk |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Naive Raw Chat History** (with rows & chart specs) | ~1,200 | ~4,500 | ~8,900 | ~28,000+ | High (3-6s) | Context overflow, stale data confusion |
| **Full Assistant Text History** (no rows, but long narratives) | ~1,200 | ~2,100 | ~3,200 | ~11,500 | Medium (2-3s) | Model distracted by previous narratives |
| **AskIt Decontextualization + Compact Memory** | **~1,100** | **~1,250** | **~1,350** | **~6,200** | **Fast (<1.2s)** | **Deterministic, zero row leakage, <600 token history cap** |

---

## 4. Implementation Steps in this Roadmap

- [STEP-01: QueryState Extension & Compact History Schema](./STEP-01-compact-history-and-query-state.md)
- [STEP-02: Fast Query Rewriter & Coreference Resolution](./STEP-02-query-rewriting-and-decontextualization.md)
- [STEP-03: SQL Context Carryover & Drill-Down Logic](./STEP-03-sql-context-carryover.md)
- [STEP-04: API, Database & Frontend Thread Integration](./STEP-04-frontend-and-api-integration.md)
