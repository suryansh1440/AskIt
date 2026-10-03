# STEP-09 — Text-to-SQL Agent (LangGraph)

---

## ✅ Previous Progress
- ✅ STEP-01–03: Infrastructure + auth
- ✅ STEP-04: File upload
- ✅ STEP-05: Ingestion → Parquet → DuckDB
- ✅ STEP-06: Data profiling
- ✅ STEP-07: Semantic layer (column types + meanings)
- ✅ STEP-08: Schema RAG (pgvector semantic column search)

---

## 🎯 Goal
Build the first AI query agent: user asks a question in natural language, the agent
generates SQL, executes it on DuckDB, and returns the result.

After this step:
- `POST /conversations/{id}/query` accepts a question
- The LangGraph agent retrieves relevant columns (STEP-08)
- Generates SQL using the semantic layer context
- Validates the SQL (read-only, tables exist)
- Executes on DuckDB
- Returns result rows + the SQL used

This is the core of the product. Later steps add visualization, verification, and multi-agent reasoning on top.

---

## 📐 Design (OOP / SOLID)

### The agent pipeline (LangGraph nodes)

```
User Question
      ↓
[Node 1] IntentNode     — what kind of query is this?
      ↓
[Node 2] SchemaNode     — which columns are relevant? (STEP-08 retrieval)
      ↓
[Node 3] SQLGenNode     — generate SQL using LLM + semantic context
      ↓
[Node 4] SQLValidNode   — check SQL is safe + read-only
      ↓
[Node 5] ExecuteNode    — run on DuckDB
      ↓
[Node 6] ResultNode     — format results
      ↓
Answer
```

Each node is a pure Python function — easy to test and replace.

### State object

LangGraph passes a shared `QueryState` between all nodes:

```python
class QueryState(TypedDict):
    question: str
    dataset_id: str
    user_id: str
    relevant_columns: list[str]
    semantic_layer: SemanticLayer
    generated_sql: str
    sql_valid: bool
    result_rows: list[dict]
    error: str | None
```

### Classes

```
QueryAgentBuilder (agents/query_agent.py)
  └── build() → LangGraph compiled graph

SQLGuard (security/sql_guard.py)
  └── validate(sql) → (is_valid, reason)

ConversationService (services/conversation_service.py)
  └── create_message(conversation_id, ...) → Message
```

---

## 📁 Files to Create / Modify

```
backend/
├── app/
│   ├── agents/
│   │   ├── __init__.py
│   │   ├── query_agent.py       ← LangGraph graph
│   │   └── nodes/
│   │       ├── __init__.py
│   │       ├── schema_node.py
│   │       ├── sql_gen_node.py
│   │       └── execute_node.py
│   │
│   ├── security/
│   │   ├── __init__.py
│   │   └── sql_guard.py         ← read-only SQL validation
│   │
│   ├── models/
│   │   ├── conversation.py      ← Conversation + Message models
│   │
│   ├── schemas/
│   │   ├── conversation.py
│   │   └── query.py
│   │
│   └── api/
│       └── conversations.py     ← /conversations + /query endpoint
```

---

## 🔨 Implementation

### Step 9.1 — Update `requirements.txt`

```
langchain==0.3.3
langchain-openai==0.2.2
langgraph==0.2.28
sqlglot==25.26.0
```

---

### Step 9.2 — SQL Guard `security/sql_guard.py`

```python
import sqlglot
from sqlglot import exp

# Commands that are NEVER allowed, regardless of LLM output
BLOCKED_STATEMENTS = {
    "drop", "delete", "update", "insert", "alter",
    "create", "truncate", "copy", "load", "replace",
}

class SQLGuard:
    """
    Validates LLM-generated SQL before execution.
    This is a hard security layer — LLM prompt alone is NOT sufficient.
    """

    def validate(self, sql: str) -> tuple[bool, str]:
        """
        Returns (is_valid, reason).
        is_valid=True means the SQL is safe to execute.
        """
        sql_lower = sql.strip().lower()

        # 1. Must start with SELECT
        if not sql_lower.startswith("select"):
            return False, "Only SELECT statements are allowed."

        # 2. Parse and check for dangerous AST nodes
        try:
            parsed = sqlglot.parse_one(sql)
        except Exception:
            return False, "SQL could not be parsed — invalid syntax."

        for node in parsed.walk():
            node_type = type(node).__name__.lower()
            if node_type in BLOCKED_STATEMENTS:
                return False, f"Statement '{node_type}' is not allowed."

        # 3. No semicolons inside the query (prevent injection)
        if ";" in sql.strip()[:-1]:  # allow trailing semicolon only
            return False, "Multiple statements are not allowed."

        return True, "OK"
```

---

### Step 9.3 — Query state `agents/query_agent.py`

```python
from typing import TypedDict
from langgraph.graph import StateGraph, END

class QueryState(TypedDict):
    """Shared state passed between all agent nodes."""
    question: str
    dataset_id: str
    user_id: str
    relevant_columns: list[str]      # from schema retrieval
    schema_context: str              # formatted for LLM prompt
    generated_sql: str
    sql_valid: bool
    sql_error: str | None
    result_rows: list[dict]
    error: str | None
```

---

### Step 9.4 — Schema node `agents/nodes/schema_node.py`

```python
from app.agents.query_agent import QueryState
from app.retrieval.schema_retrieval import SchemaRetrievalService
from app.services.semantic_layer_service import SemanticLayerService
from app.core.database import AsyncSessionLocal

async def schema_node(state: QueryState) -> QueryState:
    """
    Node 1: Retrieve relevant columns using semantic search.
    Builds a concise schema context string for the SQL generation prompt.
    """
    async with AsyncSessionLocal() as db:
        # Find relevant columns via pgvector similarity search
        retrieval = SchemaRetrievalService(db)
        relevant_cols = await retrieval.search(
            dataset_id=state["dataset_id"],
            query=state["question"],
            top_k=10,
        )

        # Load full semantic layer for context
        sem_service = SemanticLayerService(db)
        layer = await sem_service.get(state["dataset_id"])

    if not layer:
        return {**state, "error": "Semantic layer not found. Please wait for ingestion to complete."}

    # Filter to only relevant columns
    relevant_set = set(relevant_cols)
    relevant_layer_cols = [c for c in layer.columns if c.name in relevant_set]

    # Format for LLM prompt
    table_name = f"dataset_{state['dataset_id'].replace('-', '_')}"
    schema_lines = [f"Table: {table_name}"]
    for col in relevant_layer_cols:
        schema_lines.append(
            f"  - {col.name} ({col.column_type}): {col.label}. {col.description}"
        )

    return {
        **state,
        "relevant_columns": relevant_cols,
        "schema_context": "\n".join(schema_lines),
    }
```

---

### Step 9.5 — SQL generation node `agents/nodes/sql_gen_node.py`

```python
from langchain_openai import ChatOpenAI
from langchain.schema import HumanMessage, SystemMessage
from app.agents.query_agent import QueryState
from app.config import settings

llm = ChatOpenAI(model="gpt-4o-mini", temperature=0, api_key=settings.OPENAI_API_KEY)

SYSTEM_PROMPT = """You are an expert SQL analyst. 
Generate a single valid DuckDB SQL SELECT query to answer the user's question.
Use ONLY the columns and table provided in the schema.
Do NOT use columns not in the schema.
Return ONLY the SQL query, no explanation, no markdown."""

async def sql_gen_node(state: QueryState) -> QueryState:
    """
    Node 2: Generate SQL using LLM with schema context.
    Uses gpt-4o-mini for cost efficiency.
    """
    if state.get("error"):
        return state

    prompt = f"""Schema:
{state['schema_context']}

User question: {state['question']}

Generate a DuckDB SQL SELECT query to answer this question."""

    messages = [
        SystemMessage(content=SYSTEM_PROMPT),
        HumanMessage(content=prompt),
    ]

    response = await llm.ainvoke(messages)
    sql = response.content.strip().strip("```sql").strip("```").strip()

    return {**state, "generated_sql": sql}
```

---

### Step 9.6 — Execute node `agents/nodes/execute_node.py`

```python
from app.agents.query_agent import QueryState
from app.security.sql_guard import SQLGuard
from app.engines.duckdb_engine import DuckDBEngine

sql_guard = SQLGuard()

async def validate_and_execute_node(state: QueryState) -> QueryState:
    """
    Node 3: Validate SQL safety, then execute on DuckDB.
    """
    if state.get("error"):
        return state

    sql = state["generated_sql"]

    # 1. Security validation
    is_valid, reason = sql_guard.validate(sql)
    if not is_valid:
        return {**state, "sql_valid": False, "sql_error": reason, "error": f"SQL rejected: {reason}"}

    # 2. Execute
    try:
        engine = DuckDBEngine()
        rows = engine.execute(sql)
        return {**state, "sql_valid": True, "result_rows": rows}
    except Exception as e:
        return {**state, "sql_valid": False, "error": f"Query failed: {str(e)}"}
```

---

### Step 9.7 — Build LangGraph `agents/query_agent.py` (full)

```python
from langgraph.graph import StateGraph, END
from app.agents.nodes.schema_node import schema_node
from app.agents.nodes.sql_gen_node import sql_gen_node
from app.agents.nodes.execute_node import validate_and_execute_node

def should_continue(state: QueryState) -> str:
    """Route to END if there's an error, otherwise continue."""
    return END if state.get("error") else "continue"

def build_query_agent():
    """
    Build the LangGraph query agent.
    Returns a compiled graph ready to invoke.
    """
    graph = StateGraph(QueryState)

    # Add nodes
    graph.add_node("schema", schema_node)
    graph.add_node("sql_gen", sql_gen_node)
    graph.add_node("execute", validate_and_execute_node)

    # Define edges
    graph.set_entry_point("schema")
    graph.add_edge("schema", "sql_gen")
    graph.add_edge("sql_gen", "execute")
    graph.add_edge("execute", END)

    return graph.compile()

# Compiled agent singleton
query_agent = build_query_agent()
```

---

### Step 9.8 — Conversation model `models/conversation.py`

```python
import uuid
from datetime import datetime
from sqlalchemy import String, Text, DateTime, JSON
from sqlalchemy.orm import Mapped, mapped_column
from app.core.database import Base

class Conversation(Base):
    __tablename__ = "conversations"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(String, nullable=False, index=True)
    dataset_id: Mapped[str] = mapped_column(String, nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class Message(Base):
    __tablename__ = "messages"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    conversation_id: Mapped[str] = mapped_column(String, nullable=False, index=True)
    role: Mapped[str] = mapped_column(String(20), nullable=False)  # "user" or "assistant"
    content: Mapped[str] = mapped_column(Text, nullable=False)
    sql_query: Mapped[str] = mapped_column(Text, nullable=True)
    result_json: Mapped[str] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
```

---

### Step 9.9 — Query API endpoint `api/conversations.py`

```python
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.api.auth import get_current_user_dep
from app.agents.query_agent import query_agent, QueryState
import json

router = APIRouter(prefix="/conversations", tags=["Conversations"])

class QueryRequest(BaseModel):
    question: str
    dataset_id: str

class QueryResponse(BaseModel):
    question: str
    sql: str | None
    rows: list[dict]
    error: str | None

@router.post("/query", response_model=QueryResponse)
async def run_query(
    body: QueryRequest,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Run a natural language query against a dataset."""
    initial_state: QueryState = {
        "question": body.question,
        "dataset_id": body.dataset_id,
        "user_id": user.id,
        "relevant_columns": [],
        "schema_context": "",
        "generated_sql": "",
        "sql_valid": False,
        "sql_error": None,
        "result_rows": [],
        "error": None,
    }

    final_state = await query_agent.ainvoke(initial_state)

    return QueryResponse(
        question=body.question,
        sql=final_state.get("generated_sql"),
        rows=final_state.get("result_rows", []),
        error=final_state.get("error"),
    )
```

---

### Step 9.10 — Register router + migration

In `main.py`:
```python
from app.api.conversations import router as conv_router
app.include_router(conv_router)
```

```bash
alembic revision --autogenerate -m "add conversations and messages tables"
alembic upgrade head
```

---

## ✔️ Verification

```bash
curl -X POST http://localhost:8000/conversations/query \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "question": "What is the total revenue by region?",
    "dataset_id": "your-dataset-id"
  }'
```

Expected:
```json
{
  "question": "What is the total revenue by region?",
  "sql": "SELECT region, SUM(revenue) AS total_revenue FROM \"dataset_abc\" GROUP BY region ORDER BY total_revenue DESC",
  "rows": [
    {"region": "North", "total_revenue": 450000},
    {"region": "South", "total_revenue": 320000}
  ],
  "error": null
}
```

| Check | Expected |
|---|---|
| Simple question returns SQL + rows | ✅ |
| SQL uses correct table name | ✅ |
| SQL uses column names from semantic layer | ✅ |
| Dangerous SQL attempt (`DROP TABLE`) | Rejected by SQLGuard |
| Wrong dataset_id | Returns error |

---

## 📝 Notes
- `gpt-4o-mini` is used for cost efficiency. Swap to `gpt-4o` for complex queries by changing the model string.
- The LangGraph graph makes it trivial to add new nodes (e.g., a retry node if SQL fails, a verification node) without restructuring the whole pipeline.
- In STEP-12, this simple 3-node graph expands into a full supervisor with Schema Agent, SQL Agent, Analysis Agent, and Visualization Agent.
- In STEP-13, each node will emit Socket.IO events so the frontend can show progress in real time.
