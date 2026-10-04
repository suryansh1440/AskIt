# STEP 04 — API, Database & Frontend Thread Integration

## Objective
Wire the multi-turn memory pipeline end-to-end: fetch compact history in the API routes, initialize the LangGraph state, and render contextual follow-up indicators in the frontend UI.

---

## 1. Backend API Pipeline Integration

### 1.1 Updating `_execute_query_background` in `app/api/conversations.py`
Before starting the LangGraph agent, retrieve the compact history and previous turn SQL:

```python
# backend/app/api/conversations.py

async def _execute_query_background(
    job_id: str,
    conversation_id: str,
    dataset_id: Optional[str],
    source_id: Optional[str],
    user_id: str,
    question: str,
):
    """Background task to run LangGraph query agent with compact multi-turn memory."""
    async with AsyncSessionLocal() as session:
        conv_service = ConversationService(session)
        
        # 1. Fetch compact history capped to max 600 tokens
        compact_history = await conv_service.get_compact_history(
            conversation_id=conversation_id,
            max_turns=3,
            max_tokens=600,
        )
        
        # 2. Extract immediately preceding SQL query
        previous_sql = (
            compact_history[-1].get("generated_sql")
            if compact_history
            else None
        )

    # 3. Construct initial LangGraph state
    initial_state: QueryState = {
        "job_id": job_id,
        "question": question,
        "resolved_question": None,
        "is_followup": None,
        "conversation_history": compact_history,
        "previous_sql": previous_sql,
        "dataset_id": dataset_id,
        "source_id": source_id,
        "user_id": user_id,
        "conversation_id": conversation_id,
        "intent": None,
        "plan": None,
        "dialect": None,
        "table_name": None,
        "allowed_tables": None,
        "relevant_columns": None,
        "schema_context": None,
        "generated_sql": None,
        "sql_valid": None,
        "sql_error": None,
        "result_rows": None,
        "column_names": None,
        "row_count": None,
        "analysis_summary": None,
        "chart_spec": None,
        "evidence": None,
        "error": None,
    }

    # 4. Invoke multi-agent pipeline
    final_state = await query_agent.ainvoke(initial_state)

    # 5. Persist assistant message with metadata
    ...
```

---

## 2. Real-Time Socket.IO Progress Events

When a follow-up query is detected and resolved, emit a progress event to the client:

```python
# In supervisor_node.py:
if plan.get("is_followup"):
    resolved_q = plan.get("resolved_question")
    await emit_progress(
        job_id,
        "supervisor",
        f"Understood follow-up: \"{resolved_q}\""
    )
```

This gives the user instant confidence that the AI understood *"What about last year?"* before the SQL runs.

---

## 3. Frontend UX Improvements

### 3.1 Context Resolution Badge on Message Bubbles
In `frontend/src/components/workspace/MessageBubble.tsx`:
When an assistant message is a response to a follow-up, display a small badge:

```tsx
{message.resolvedQuestion && message.resolvedQuestion !== message.originalQuestion && (
  <div className="flex items-center gap-1.5 text-[11px] text-[#5f6663] bg-[#f7f8f8] border border-[#e6e8e7] px-2.5 py-1 rounded-md mb-2">
    <Sparkles className="w-3 h-3 text-[#10a37f]" />
    <span>Interpreted as: &ldquo;{message.resolvedQuestion}&rdquo;</span>
  </div>
)}
```

### 3.2 Suggested Follow-Up Chips
When clicking suggested follow-up chips at the bottom of the conversation:
- Automatically post to the existing `conversation_id`.
- The new message triggers the multi-turn memory flow seamlessly.

---

## 4. End-to-End Verification Checklist

1. **Turn 1**: *"What were the top 5 product categories by revenue in 2024?"*
   - Verify SQL has `WHERE year = 2024` and saves to conversation thread.
2. **Turn 2**: *"What about last year?"*
   - Verify `supervisor_node` resolves to *"What were the top 5 product categories by revenue in 2023?"*.
   - Verify `sql_gen_node` produces `WHERE year = 2023` reusing `SUM(revenue)`.
   - Verify token budget of history payload is `< 400` tokens.
3. **Turn 3**: *"Break that down by customer segment"*
   - Verify previous SQL query is used as base for adding `segment`.
4. **Turn 4**: *"What tables exist in this database?"* (Unrelated topic shift)
   - Verify `is_followup = false` and memory does not pollute schema lookup.
