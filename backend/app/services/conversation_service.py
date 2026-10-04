import json
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete, desc, func
from sqlalchemy.orm import selectinload
from app.models.conversation import Conversation, Message
from app.models.dataset import Dataset
from app.schemas.conversation_memory import CompactTurn


def _count_tokens(text: str, model: str = "gpt-4o-mini") -> int:
    """Count tokens in *text* using tiktoken; falls back to char/4 heuristic."""
    try:
        import tiktoken
        enc = tiktoken.encoding_for_model(model)
        return len(enc.encode(text))
    except Exception:
        # Fallback approximation: ~1 token per 4 characters
        return max(1, len(text) // 4)


class ConversationService:
    """
    Manages conversations and chat history between users and datasets.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_or_create_conversation(
        self,
        user_id: str,
        dataset_id: Optional[str] = None,
        source_id: Optional[str] = None,
        conversation_id: Optional[str] = None,
        title: Optional[str] = None,
    ) -> Conversation:
        if conversation_id:
            res = await self.db.execute(
                select(Conversation)
                .where(
                    Conversation.id == conversation_id,
                    Conversation.user_id == user_id,
                )
                .options(selectinload(Conversation.messages))
            )
            conv = res.scalar_one_or_none()
            if conv:
                return conv

        # Create new conversation
        conv_title = title or "New Query"
        conv = Conversation(
            user_id=user_id,
            dataset_id=dataset_id,
            source_id=source_id,
            title=conv_title[:250],
        )
        self.db.add(conv)
        await self.db.commit()
        await self.db.refresh(conv)
        return conv

    async def add_user_message(self, conversation_id: str, question: str) -> Message:
        msg = Message(
            conversation_id=conversation_id,
            role="user",
            content=question,
        )
        self.db.add(msg)
        await self.db.commit()
        await self.db.refresh(msg)
        return msg

    async def add_assistant_message(
        self,
        conversation_id: str,
        content: str,
        sql_query: Optional[str] = None,
        rows: Optional[List[Dict[str, Any]]] = None,
        chart_spec: Optional[Dict[str, Any]] = None,
        error: Optional[str] = None,
    ) -> Message:
        result_json_str = None
        if rows is not None:
            try:
                # Save preview (up to 100 rows in message record)
                result_json_str = json.dumps(rows[:100], default=str)
            except Exception:
                result_json_str = None

        chart_spec_str = None
        if chart_spec is not None:
            try:
                chart_spec_str = json.dumps(chart_spec, default=str)
            except Exception:
                chart_spec_str = None

        msg = Message(
            conversation_id=conversation_id,
            role="assistant",
            content=content,
            sql_query=sql_query,
            result_json=result_json_str,
            chart_spec_json=chart_spec_str,
            error=error,
        )
        self.db.add(msg)
        await self.db.commit()
        await self.db.refresh(msg)
        return msg

    async def list_conversations(
        self,
        user_id: str,
        dataset_id: Optional[str] = None,
        source_id: Optional[str] = None,
    ) -> List[Conversation]:
        query = (
            select(Conversation)
            .where(Conversation.user_id == user_id)
            .options(selectinload(Conversation.messages))
            .order_by(desc(Conversation.updated_at))
        )
        if dataset_id:
            query = query.where(Conversation.dataset_id == dataset_id)
        if source_id:
            query = query.where(Conversation.source_id == source_id)

        res = await self.db.execute(query)
        return list(res.scalars().all())

    async def get_latest_conversation_for_dataset(
        self, user_id: str, dataset_id: str
    ) -> Optional[Conversation]:
        res = await self.db.execute(
            select(Conversation)
            .where(
                Conversation.user_id == user_id,
                Conversation.dataset_id == dataset_id,
            )
            .order_by(desc(Conversation.updated_at))
            .limit(1)
        )
        return res.scalar_one_or_none()

    async def get_latest_conversation_for_source(
        self, user_id: str, source_id: str
    ) -> Optional[Conversation]:
        res = await self.db.execute(
            select(Conversation)
            .where(
                Conversation.user_id == user_id,
                Conversation.source_id == source_id,
            )
            .order_by(desc(Conversation.updated_at))
            .limit(1)
        )
        return res.scalar_one_or_none()

    async def get_conversation_with_messages(
        self,
        conversation_id: str,
        user_id: str,
        limit: Optional[int] = None,
        before_id: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        res = await self.db.execute(
            select(Conversation).where(
                Conversation.id == conversation_id,
                Conversation.user_id == user_id,
            )
        )
        conv = res.scalar_one_or_none()
        if not conv:
            return None

        # Total count of messages
        count_res = await self.db.execute(
            select(func.count(Message.id)).where(Message.conversation_id == conversation_id)
        )
        total_messages = count_res.scalar() or 0

        if limit is None:
            msg_res = await self.db.execute(
                select(Message)
                .where(Message.conversation_id == conversation_id)
                .order_by(Message.created_at.asc())
            )
            messages = list(msg_res.scalars().all())
            has_more = False
        else:
            query = select(Message).where(Message.conversation_id == conversation_id)
            if before_id:
                b_res = await self.db.execute(
                    select(Message).where(
                        Message.id == before_id,
                        Message.conversation_id == conversation_id,
                    )
                )
                before_msg = b_res.scalar_one_or_none()
                if before_msg:
                    query = query.where(Message.created_at < before_msg.created_at)

            # Query descending to get the newest (or newest relative to before_id)
            query = query.order_by(desc(Message.created_at)).limit(limit + 1)
            raw_msgs = list((await self.db.execute(query)).scalars().all())
            has_more = len(raw_msgs) > limit
            selected = raw_msgs[:limit]
            # Reverse so messages are in chronological order (oldest to newest)
            selected.reverse()
            messages = selected

        return {
            "id": conv.id,
            "user_id": conv.user_id,
            "dataset_id": conv.dataset_id,
            "source_id": conv.source_id,
            "title": conv.title,
            "created_at": conv.created_at,
            "updated_at": conv.updated_at,
            "messages": messages,
            "has_more": has_more,
            "total_messages": total_messages,
        }

    async def get_conversation(
        self, conversation_id: str, user_id: str
    ) -> Optional[Conversation]:
        res = await self.db.execute(
            select(Conversation)
            .where(
                Conversation.id == conversation_id,
                Conversation.user_id == user_id,
            )
            .options(selectinload(Conversation.messages))
        )
        return res.scalar_one_or_none()

    async def get_compact_history(
        self,
        conversation_id: str,
        max_turns: int = 3,
        max_tokens: int = 600,
    ) -> List[CompactTurn]:
        """
        Retrieve the last *max_turns* completed turns in a compact,
        token-budgeted format.  Guarantees:

        * No raw result rows are ever included (only sql_query + content).
        * Total serialised token count never exceeds *max_tokens*.
        * Newest turns are preferred when the budget is tight.

        Returns a list of CompactTurn dicts ordered oldest → newest.
        """
        # Fetch slightly more messages than needed so we can form complete pairs
        result = await self.db.execute(
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(desc(Message.created_at))
            .limit(max_turns * 2 + 2)
        )
        raw_messages = list(reversed(result.scalars().all()))

        # Build (user, assistant) turn pairs chronologically
        turns: List[CompactTurn] = []
        pending_user: Optional[str] = None
        turn_idx = 1

        for msg in raw_messages:
            if msg.role == "user":
                pending_user = msg.content
            elif msg.role == "assistant" and pending_user is not None:
                # Condense narrative: first 2 sentences, hard-capped at 200 chars
                raw_content = msg.content or ""
                sentences = raw_content.split(". ")
                short_summary = ". ".join(sentences[:2]).strip()
                if short_summary and not short_summary.endswith("."):
                    short_summary += "."
                short_summary = short_summary[:200]

                turns.append(
                    CompactTurn(
                        turn_index=turn_idx,
                        user_question=pending_user,
                        generated_sql=msg.sql_query,
                        brief_summary=short_summary or None,
                    )
                )
                pending_user = None
                turn_idx += 1

        # Keep only the most recent N turns
        recent_turns = turns[-max_turns:]

        # Apply token budget: walk newest → oldest, stop when budget exhausted
        budgeted: List[CompactTurn] = []
        total_tokens = 0

        for turn in reversed(recent_turns):
            turn_text = (
                f"Q: {turn['user_question']}\n"
                f"SQL: {turn.get('generated_sql') or ''}\n"
                f"A: {turn.get('brief_summary') or ''}"
            )
            cost = _count_tokens(turn_text)
            if total_tokens + cost > max_tokens:
                break
            total_tokens += cost
            budgeted.insert(0, turn)

        return budgeted

    async def delete_conversation(self, conversation_id: str, user_id: str) -> bool:
        res = await self.db.execute(
            select(Conversation).where(
                Conversation.id == conversation_id,
                Conversation.user_id == user_id,
            )
        )
        conv = res.scalar_one_or_none()
        if not conv:
            return False

        await self.db.delete(conv)
        await self.db.commit()
        return True
