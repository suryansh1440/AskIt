import json
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete, desc, func
from sqlalchemy.orm import selectinload
from app.models.conversation import Conversation, Message
from app.models.dataset import Dataset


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
