import uuid
from typing import List, Optional, Union
from fastapi import APIRouter, Depends, HTTPException, status, Query, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db, AsyncSessionLocal
from app.api.auth import get_current_user_dep
from app.models.user import User
from app.schemas.query import QueryRequest, QueryResponse, StartQueryResponse
from app.schemas.conversation import (
    ConversationResponse,
    ConversationSummary,
    MessageResponse,
)
from app.services.conversation_service import ConversationService
from app.agents.query_agent import query_agent, QueryState

router = APIRouter(prefix="/conversations", tags=["Conversations"])


async def _execute_query_background(
    job_id: str,
    conversation_id: str,
    dataset_id: Optional[str],
    source_id: Optional[str],
    user_id: str,
    question: str,
):
    """Background task to run LangGraph query agent and save final assistant message."""

    # ── Fetch token-budgeted history before invoking the agent ─────────────────
    compact_history = []
    previous_sql: Optional[str] = None
    async with AsyncSessionLocal() as history_db:
        svc = ConversationService(history_db)
        try:
            compact_history = await svc.get_compact_history(
                conversation_id=conversation_id,
                max_turns=3,
                max_tokens=600,
            )
            # Convenience shortcut: expose the last turn's SQL directly
            if compact_history:
                previous_sql = compact_history[-1].get("generated_sql")
        except Exception:
            # Non-fatal — proceed without history rather than failing the query
            compact_history = []
            previous_sql = None

    initial_state: QueryState = {
        "job_id": job_id,
        "question": question,
        "resolved_question": None,   # Supervisor node will fill this if follow-up
        "is_followup": None,         # Supervisor node will fill this
        "dataset_id": dataset_id,
        "source_id": source_id,
        "user_id": user_id,
        "conversation_id": conversation_id,
        # ─ Multi-turn memory ─
        "conversation_history": compact_history or None,
        "previous_sql": previous_sql,
        # ─ Pipeline fields (all start as None) ─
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
        "retry_count": 0,
        "last_sql_error": None,
    }

    run_config = {
        "run_name": f"Query: {question[:50]}",
        "tags": [
            "askit",
            "async_query",
            f"target:{'db' if source_id else 'file'}",
        ],
        "metadata": {
            "job_id": job_id,
            "conversation_id": conversation_id,
            "user_id": user_id,
            "dataset_id": dataset_id,
            "source_id": source_id,
        },
    }

    final_state = await query_agent.ainvoke(initial_state, config=run_config)

    generated_sql = final_state.get("generated_sql")
    result_rows = final_state.get("result_rows") or []
    analysis_summary = final_state.get("analysis_summary")
    chart_spec = final_state.get("chart_spec")
    error_msg = final_state.get("error")

    if error_msg and error_msg.startswith("CLARIFICATION:"):
        assistant_content = error_msg.replace("CLARIFICATION:", "").strip()
        error_msg = None
    else:
        assistant_content = (
            analysis_summary
            if analysis_summary
            else (
                f"Executed query returning {len(result_rows)} row(s)."
                if not error_msg
                else f"Query failed: {error_msg}"
            )
        )

    chart_spec_dict = (
        chart_spec.model_dump()
        if hasattr(chart_spec, "model_dump")
        else (chart_spec.dict() if hasattr(chart_spec, "dict") else chart_spec)
    ) if chart_spec else None

    async with AsyncSessionLocal() as session:
        conv_service = ConversationService(session)
        await conv_service.add_assistant_message(
            conversation_id=conversation_id,
            content=assistant_content,
            sql_query=generated_sql,
            rows=result_rows,
            chart_spec=chart_spec_dict,
            error=error_msg,
        )


@router.post("/query", response_model=StartQueryResponse)
async def run_query(
    body: QueryRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    Start an asynchronous natural language analytical query job.
    Returns job_id and conversation_id immediately.
    Frontend connects to Socket.IO room `job_{job_id}` for live progress.
    """
    job_id = str(uuid.uuid4())
    conv_service = ConversationService(db)

    # 1. Get or create conversation thread
    conv = await conv_service.get_or_create_conversation(
        user_id=current_user.id,
        dataset_id=body.dataset_id,
        source_id=body.source_id,
        conversation_id=body.conversation_id,
        title=body.question[:60],
    )

    # 2. Record User Message
    await conv_service.add_user_message(conv.id, body.question)

    # 3. Schedule background agent execution
    background_tasks.add_task(
        _execute_query_background,
        job_id=job_id,
        conversation_id=conv.id,
        dataset_id=body.dataset_id,
        source_id=body.source_id,
        user_id=current_user.id,
        question=body.question,
    )

    return StartQueryResponse(
        job_id=job_id,
        conversation_id=conv.id,
        message="Query execution started. Connect to Socket.IO room for real-time progress.",
    )


@router.post("/query/sync", response_model=QueryResponse)
async def run_query_sync(
    body: QueryRequest,
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    Synchronous query execution endpoint (for testing or non-realtime callers).
    """
    conv_service = ConversationService(db)
    job_id = str(uuid.uuid4())

    # 1. Get or create conversation thread
    conv = await conv_service.get_or_create_conversation(
        user_id=current_user.id,
        dataset_id=body.dataset_id,
        source_id=body.source_id,
        conversation_id=body.conversation_id,
        title=body.question[:60],
    )

    # 2. Record User Message
    await conv_service.add_user_message(conv.id, body.question)

    # 3. Fetch compact history (same token-budgeted approach as background task)
    sync_history = []
    sync_prev_sql = None
    try:
        sync_history = await conv_service.get_compact_history(
            conversation_id=conv.id,
            max_turns=3,
            max_tokens=600,
        )
        if sync_history:
            sync_prev_sql = sync_history[-1].get("generated_sql")
    except Exception:
        sync_history = []
        sync_prev_sql = None

    # 4. Invoke LangGraph Query Agent Pipeline
    initial_state: QueryState = {
        "job_id": job_id,
        "question": body.question,
        "resolved_question": None,
        "is_followup": None,
        "dataset_id": body.dataset_id,
        "source_id": body.source_id,
        "user_id": current_user.id,
        "conversation_id": conv.id,
        # ─ Multi-turn memory ─
        "conversation_history": sync_history or None,
        "previous_sql": sync_prev_sql,
        # ─ Pipeline fields ─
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
        "retry_count": 0,
        "last_sql_error": None,
    }

    run_config = {
        "run_name": f"SyncQuery: {body.question[:50]}",
        "tags": [
            "askit",
            "sync_query",
            f"target:{'db' if body.source_id else 'file'}",
        ],
        "metadata": {
            "conversation_id": conv.id,
            "user_id": current_user.id,
            "dataset_id": body.dataset_id,
            "source_id": body.source_id,
        },
    }

    final_state = await query_agent.ainvoke(initial_state, config=run_config)

    generated_sql = final_state.get("generated_sql")
    result_rows = final_state.get("result_rows") or []
    column_names = final_state.get("column_names") or []
    plan = final_state.get("plan")
    analysis_summary = final_state.get("analysis_summary")
    chart_spec = final_state.get("chart_spec")
    evidence = final_state.get("evidence")
    error_msg = final_state.get("error")

    # 4. Record Assistant Message
    if error_msg and error_msg.startswith("CLARIFICATION:"):
        assistant_content = error_msg.replace("CLARIFICATION:", "").strip()
        error_msg = None
    else:
        assistant_content = (
            analysis_summary
            if analysis_summary
            else (
                f"Executed query returning {len(result_rows)} row(s)."
                if not error_msg
                else f"Query failed: {error_msg}"
            )
        )

    chart_spec_dict = (
        chart_spec.model_dump()
        if hasattr(chart_spec, "model_dump")
        else (chart_spec.dict() if hasattr(chart_spec, "dict") else chart_spec)
    ) if chart_spec else None

    await conv_service.add_assistant_message(
        conversation_id=conv.id,
        content=assistant_content,
        sql_query=generated_sql,
        rows=result_rows,
        chart_spec=chart_spec_dict,
        error=error_msg,
    )

    return QueryResponse(
        conversation_id=conv.id,
        question=body.question,
        plan=dict(plan) if plan else None,
        sql=generated_sql,
        rows=result_rows,
        columns=column_names,
        row_count=len(result_rows),
        analysis_summary=analysis_summary,
        chart_spec=chart_spec,
        evidence=evidence,
        error=error_msg,
    )



@router.get("", response_model=List[ConversationSummary])
async def list_conversations(
    dataset_id: Optional[str] = Query(None, description="Filter by dataset UUID"),
    source_id: Optional[str] = Query(None, description="Filter by live data source UUID"),
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """List conversations for the current user."""
    conv_service = ConversationService(db)
    convs = await conv_service.list_conversations(current_user.id, dataset_id, source_id)
    return [
        ConversationSummary(
            id=c.id,
            dataset_id=c.dataset_id,
            source_id=c.source_id,
            title=c.title,
            created_at=c.created_at,
            updated_at=c.updated_at,
            message_count=len(c.messages) if c.messages else 0,
        )
        for c in convs
    ]


@router.get("/dataset/{dataset_id}", response_model=Optional[ConversationResponse])
async def get_dataset_conversation(
    dataset_id: str,
    limit: Optional[int] = Query(None, description="Max messages to fetch (most recent)"),
    before_id: Optional[str] = Query(None, description="Fetch messages older than this message ID"),
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve the latest conversation and recent messages for a dataset."""
    conv_service = ConversationService(db)
    conv = await conv_service.get_latest_conversation_for_dataset(
        user_id=current_user.id,
        dataset_id=dataset_id,
    )
    if not conv:
        return None
    return await conv_service.get_conversation_with_messages(
        conversation_id=conv.id,
        user_id=current_user.id,
        limit=limit,
        before_id=before_id,
    )


@router.get("/source/{source_id}", response_model=Optional[ConversationResponse])
async def get_source_conversation(
    source_id: str,
    limit: Optional[int] = Query(None, description="Max messages to fetch (most recent)"),
    before_id: Optional[str] = Query(None, description="Fetch messages older than this message ID"),
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve the latest conversation and recent messages for a live data source."""
    conv_service = ConversationService(db)
    conv = await conv_service.get_latest_conversation_for_source(
        user_id=current_user.id,
        source_id=source_id,
    )
    if not conv:
        return None
    return await conv_service.get_conversation_with_messages(
        conversation_id=conv.id,
        user_id=current_user.id,
        limit=limit,
        before_id=before_id,
    )



@router.get("/{conversation_id}", response_model=ConversationResponse)
async def get_conversation(
    conversation_id: str,
    limit: Optional[int] = Query(None, description="Max messages to fetch (most recent)"),
    before_id: Optional[str] = Query(None, description="Fetch messages older than this message ID"),
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve full or paginated conversation thread and message history."""
    conv_service = ConversationService(db)
    data = await conv_service.get_conversation_with_messages(
        conversation_id=conversation_id,
        user_id=current_user.id,
        limit=limit,
        before_id=before_id,
    )
    if not data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )
    return data


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Delete a conversation thread."""
    conv_service = ConversationService(db)
    deleted = await conv_service.delete_conversation(conversation_id, current_user.id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found",
        )
    return None
