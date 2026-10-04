# STEP 01 — QueryState Extension & Compact History Schema

## Objective
Extend `QueryState` in the LangGraph agent and build a token-budgeted history extractor in `ConversationService`. This ensures that downstream nodes have access to previous turns while strictly capping memory size to **under 600 tokens**.

---

## 1. Schema Definitions

### 1.1 CompactTurn TypedDict
Define a lightweight data structure specifically for conversation history:

```python
# backend/app/schemas/conversation_memory.py

from typing import TypedDict, Optional

class CompactTurn(TypedDict):
    """
    Lightweight, distilled representation of a past conversation turn.
    Guaranteed to contain zero raw data rows and zero chart JSON specs.
    """
    turn_index: int
    user_question: str
    generated_sql: Optional[str]
    brief_summary: Optional[str]  # 1-2 sentence core finding
```

### 1.2 Updated `QueryState`
Add multi-turn memory fields to `QueryState` in `backend/app/agents/query_agent.py`:

```python
class QueryState(TypedDict):
    # Core Input
    job_id: str
    question: str                         # Raw user input (e.g. "What about last year?")
    resolved_question: Optional[str]      # Decontextualized standalone prompt
    is_followup: Optional[bool]           # True if question refers to previous turn
    
    # Multi-Turn Memory (Token-Budgeted)
    conversation_history: Optional[List[CompactTurn]]
    previous_sql: Optional[str]           # SQL from immediately preceding turn
    
    # Identifiers
    dataset_id: Optional[str]
    source_id: Optional[str]
    user_id: Optional[str]
    conversation_id: Optional[str]
    
    # Planning & Dialect
    intent: Optional[str]
    plan: Optional[SupervisorPlan]
    dialect: Optional[str]
    table_name: Optional[str]
    allowed_tables: Optional[List[str]]
    relevant_columns: Optional[List[str]]
    schema_context: Optional[str]
    
    # Execution & Results
    generated_sql: Optional[str]
    sql_valid: Optional[bool]
    sql_error: Optional[str]
    result_rows: Optional[List[Dict[str, Any]]]
    column_names: Optional[List[str]]
    row_count: Optional[int]
    analysis_summary: Optional[str]
    chart_spec: Optional[ChartSpec]
    evidence: Optional[Evidence]
    error: Optional[str]
```

---

## 2. Token-Budgeted History Fetcher

In `backend/app/services/conversation_service.py`, implement `get_compact_history`:

### Key Design Principles:
1. **Never read raw result rows**: Skip the `rows` column of the `messages` table.
2. **Summarize narratives**: If `assistant.content` is a multi-paragraph report, truncate to the first 150 characters or first 2 sentences.
3. **Budget Hard-Cap**: Use `tiktoken` to ensure the total history never exceeds `max_tokens` (default: 600 tokens).

```python
import tiktoken

def count_tokens(text: str, model: str = "gpt-4o-mini") -> int:
    try:
        enc = tiktoken.encoding_for_model(model)
        return len(enc.encode(text))
    except Exception:
        # Fallback approximation: 1 token ≈ 4 characters
        return len(text) // 4


async def get_compact_history(
    self,
    conversation_id: str,
    max_turns: int = 3,
    max_tokens: int = 600,
) -> List[CompactTurn]:
    """
    Retrieves the last N turns of conversation in a compact, token-efficient format.
    Guaranteed not to exceed `max_tokens`.
    """
    # Fetch recent messages ordered by creation time
    result = await self.db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .order_by(desc(Message.created_at))
        .limit(max_turns * 2 + 1)
    )
    raw_messages = list(reversed(result.scalars().all()))

    turns: List[CompactTurn] = []
    current_user_msg = None
    turn_idx = 1

    for msg in raw_messages:
        if msg.role == "user":
            current_user_msg = msg.content
        elif msg.role == "assistant" and current_user_msg:
            # Extract first 2 sentences of narrative summary
            sentences = (msg.content or "").split(". ")
            short_summary = ". ".join(sentences[:2]).strip()
            if short_summary and not short_summary.endswith("."):
                short_summary += "."

            turns.append({
                "turn_index": turn_idx,
                "user_question": current_user_msg,
                "generated_sql": msg.sql_query,
                "brief_summary": short_summary[:200],
            })
            current_user_msg = None
            turn_idx += 1

    # Keep only the last `max_turns`
    recent_turns = turns[-max_turns:]

    # Enforce token budget from newest to oldest
    budgeted_turns: List[CompactTurn] = []
    total_tokens = 0

    for turn in reversed(recent_turns):
        turn_text = f"Q: {turn['user_question']}\nSQL: {turn.get('generated_sql') or ''}\nA: {turn.get('brief_summary') or ''}"
        turn_tokens = count_tokens(turn_text)

        if total_tokens + turn_tokens > max_tokens:
            break

        total_tokens += turn_tokens
        budgeted_turns.insert(0, turn)

    return budgeted_turns
```

---

## 3. Benefits of this Architecture
1. **Zero Database Ingestion Overhead**: Reuses the existing `messages` table.
2. **Safe from Token Overflow**: Hard-capped at 600 tokens, meaning even a 50-turn conversation uses the same predictable, small token footprint.
3. **No Row Data Leaks**: Raw database records never get recycled into the model's prompt.
