# STEP 02 — Fast Query Rewriting & Decontextualization

## Objective
Implement **Query Decontextualization (Coreference Resolution)**. This step transforms vague, contextual user follow-ups (such as *"What about last year?"* or *"Filter to Europe"*) into completely self-contained, standalone analytical questions before heavy agent processing begins.

---

## 1. Why Decontextualization is Critical for Text-to-SQL

### The Problem with Contextual Prompts in RAG & SQL
Consider a user who asks:
1. **Turn 1**: *"What were our top 5 revenue-generating product categories in 2024?"*
   - SQL: `SELECT category, SUM(revenue) FROM sales WHERE year = 2024 GROUP BY 1 ORDER BY 2 DESC LIMIT 5`
2. **Turn 2**: *"What about last year?"*

If you pass *"What about last year?"* directly to:
- **Vector Search / Schema RAG**: The embedding for *"What about last year?"* has zero similarity with `product_name`, `revenue`, or `category`. Vector search returns useless columns.
- **SQL Gen Node**: The model has to balance the entire previous turn narrative, SQL, and the vague phrase, leading to syntax errors or missed table names.

### The Solution: Standalone Query Resolution
```
User Input: "What about last year?"
                     │
                     ▼
┌────────────────────────────────────────────────────────┐
│  LIGHTWEIGHT DECONTEXTUALIZER (gpt-4o-mini, ~180ms)    │
│  - Input: Recent Turn Summary + Current Follow-up      │
│  - Rules: Replace pronouns & implicit temporal ranges  │
└────────────────────────────────────────────────────────┘
                     │
                     ▼
Resolved Query: "What were our top 5 revenue-generating product categories in 2023?"
                     │
                     ▼
┌────────────────────────────────────────────────────────┐
│  DOWNSTREAM AGENT PIPELINE                             │
│  - Schema RAG matches "revenue", "category", "sales"   │
│  - SQL Gen writes exact 2023 query                     │
│  - Zero conversation bloat downstream!                 │
└────────────────────────────────────────────────────────┘
```

---

## 2. Integrated Decontextualizer in Supervisor Node

Rather than introducing an extra LLM call that increases latency, we integrate coreference resolution directly into the existing `supervisor_node.py` (which already uses fast structured output).

### 2.1 Enhanced Supervisor Schema
```python
class SupervisorPlan(TypedDict):
    query_type: Literal["simple", "aggregation", "trend", "comparison", "geo", "analysis", "overview"]
    needs_analysis: bool
    needs_geo: bool
    clarification_needed: bool
    clarification_question: Optional[str]
    
    # Follow-Up Resolution Fields
    is_followup: bool
    resolved_question: str   # Self-contained standalone version of the question
```

### 2.2 System Prompt for Decontextualization
```python
DECONTEXTUALIZER_SYSTEM_PROMPT = """You are a senior data analytics supervisor and conversation decontextualizer.

Your job is twofold:
1. Determine if the user's current question is a follow-up to previous queries in the conversation.
2. If it IS a follow-up (e.g. "what about last year?", "break that down by country", "filter to enterprise"), rewrite it into a COMPLETE, SELF-CONTAINED standalone analytical question that can be understood without any prior chat history.
3. If it is a brand-new, unrelated question, leave is_followup = false and keep resolved_question identical to the user's question.

FEW-SHOT EXAMPLES:
Context: [Turn 1: "Show top 5 product categories by revenue in 2024"]
Input: "What about last year?"
-> is_followup: true
-> resolved_question: "What were the top 5 product categories by revenue in 2023?"

Context: [Turn 1: "How many users signed up this month?"]
Input: "Filter that to enterprise users"
-> is_followup: true
-> resolved_question: "How many enterprise users signed up this month?"

Context: [Turn 1: "Show total sales for Q3"]
Input: "Can you also show the average order value?"
-> is_followup: true
-> resolved_question: "What is the average order value for Q3 sales?"

Context: [Turn 1: "Show top 5 products by revenue"]
Input: "What tables are in this database?"
-> is_followup: false
-> resolved_question: "What tables are in this database?"
"""
```

### 2.3 Prompt Payload Construction
In `supervisor_node.py`:
```python
history = state.get("conversation_history") or []
history_snippets = []

for turn in history:
    history_snippets.append(
        f"[Turn {turn['turn_index']}]\n"
        f"User: {turn['user_question']}\n"
        f"SQL: {turn.get('generated_sql') or 'N/A'}\n"
        f"Result: {turn.get('brief_summary') or 'N/A'}"
    )

history_block = (
    "CONVERSATION HISTORY:\n" + "\n\n".join(history_snippets)
    if history_snippets
    else "CONVERSATION HISTORY: (None - This is the first turn)"
)

user_prompt = f"""{history_block}

CURRENT USER INPUT:
{state['question']}
"""
```

---

## 3. Propagation Across the Agent Graph

Once `supervisor_node` resolves the query:
1. `state["resolved_question"]` is set (e.g., *"What were the top 5 product categories by revenue in 2023?"*).
2. `schema_node.py` uses `state["resolved_question"]` for semantic column matching instead of the vague phrase.
3. `sql_gen_node.py` receives both:
   - `question = state["resolved_question"]`
   - `previous_sql = state.get("previous_sql")` (for drill-down CTE reuse).

This achieves **100% semantic clarity** with zero token bloat in downstream nodes.
