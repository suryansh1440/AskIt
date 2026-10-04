# STEP 03 — SQL Context Carryover & Drill-Down Logic

## Objective
Enable `sql_gen_node.py` to seamlessly handle analytical drill-downs (e.g., *"Filter that to North America"*, *"Now group by month"*, or *"What about last year?"*) by carrying over the preceding SQL structure without re-inferring complex joins from scratch.

---

## 1. The Challenge of Follow-Up SQL Generation

In multi-turn analytics, users frequently perform **iterative query refinement**:
1. **Base Query**: *"What were our top 10 products by revenue in 2024?"*
   - Requires joining `sales_orders`, `order_items`, and `products`.
2. **Drill-down**: *"Filter that to the North American region."*

### Why Naive Approaches Fail
- If the model doesn't see the previous SQL, it might join `regions` through a completely different, incompatible foreign key path or alias tables differently.
- If the model is flooded with all previous assistant responses, it wastes tokens and risks hallucinating columns from earlier, unrelated questions.

### The Optimal Solution: Selective SQL Lineage
Pass ONLY the immediately preceding SQL query (`previous_sql`) as a reference query when `is_followup == True`.

---

## 2. Updated `sql_gen_node.py` Implementation

### 2.1 Context Injection in Prompt
In `backend/app/agents/nodes/sql_gen_node.py`:

```python
# Extract state parameters
question = state.get("resolved_question") or state.get("question", "")
previous_sql = state.get("previous_sql") if state.get("is_followup") else None
dialect = state.get("dialect", "duckdb")
schema_context = state.get("schema_context", "")

previous_sql_block = ""
if previous_sql:
    previous_sql_block = f"""
PREVIOUS WORKING SQL QUERY:
The user is refining or following up on the following SQL query from the previous turn:
```sql
{previous_sql}
```
INSTRUCTION FOR FOLLOW-UPS:
- You may reuse the existing table joins, column aliases, and structure of the previous query where appropriate.
- Modify the WHERE clause, GROUP BY, or date filters to accurately satisfy the current resolved question.
- Do NOT carry over filters that contradict the new question.
"""

user_prompt = f"""Question: {question}

Schema Context:
{schema_context}
{previous_sql_block}
Generate the optimized {dialect.upper()} SQL query:"""
```

---

## 3. Query Modification Patterns Handled

### Pattern 1: Temporal Substitution ("What about last year?")
- **Previous SQL**: `... WHERE EXTRACT(YEAR FROM order_date) = 2024 ...`
- **Updated SQL**: `... WHERE EXTRACT(YEAR FROM order_date) = 2023 ...`
- **Benefit**: Reuses exact metric calculation (`ROUND(SUM(revenue), 2)`) and table joins without recalculating formulas.

### Pattern 2: Dimension Drill-Down ("Break that down by region")
- **Previous SQL**: `SELECT category, SUM(revenue) FROM sales GROUP BY category`
- **Updated SQL**: `SELECT category, region, SUM(revenue) FROM sales GROUP BY category, region ORDER BY category, SUM(revenue) DESC`

### Pattern 3: Filter Addition ("Filter that to only completed orders")
- **Previous SQL**: `... WHERE region = 'North'`
- **Updated SQL**: `... WHERE region = 'North' AND status = 'completed'`

---

## 4. AST Guardrail & Dialect Safety
The newly generated SQL is passed to `app.core.sql_guardrails.check_sql_safety(sql, dialect)`.
- Validates that no destructive statements (`DROP`, `DELETE`, `ALTER`) were injected.
- Confirms read-only compliance before executing against the DuckDB/PostgreSQL/MySQL engine.
