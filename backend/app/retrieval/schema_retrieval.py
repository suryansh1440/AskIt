import logging
from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete, text
from app.models.schema_embedding import SchemaEmbedding
from app.retrieval.embeddings import embedding_provider
from app.schemas.semantic import SemanticLayer

logger = logging.getLogger(__name__)


class SchemaRetrievalService:
    """
    Service for embedding dataset schemas into pgvector and performing
    semantic vector similarity search over tables and columns.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def embed_schema(self, dataset_id: str, layer: SemanticLayer) -> int:
        """
        Create vector embeddings for every column in the dataset's semantic layer.
        Replaces any existing embeddings for this dataset.
        """
        if not layer or not layer.columns:
            logger.info("No columns found to embed for dataset %s", dataset_id)
            return 0

        # Clear existing embeddings for this dataset
        await self.db.execute(
            delete(SchemaEmbedding).where(SchemaEmbedding.dataset_id == dataset_id)
        )

        texts: List[str] = []
        columns = layer.columns

        for col in columns:
            aliases_str = ", ".join(col.aliases) if col.aliases else "none"
            text_repr = (
                f"Column: {col.name}. "
                f"Label: {col.label}. "
                f"Role: {col.column_type}. "
                f"Aliases: {aliases_str}. "
                f"Description: {col.description or ''}. "
                f"Aggregation: {col.aggregation or 'none'}."
            )
            texts.append(text_repr)

        try:
            embeddings = await embedding_provider.embed_batch(texts)
        except Exception as e:
            logger.error("Failed to generate OpenAI embeddings for dataset %s: %s", dataset_id, e)
            raise e

        # Insert embeddings into database
        for col, text_repr, emb in zip(columns, texts, embeddings):
            record = SchemaEmbedding(
                dataset_id=dataset_id,
                column_name=col.name,
                text_content=text_repr,
                embedding=emb,
            )
            self.db.add(record)

        await self.db.commit()
        logger.info("Successfully embedded %d columns for dataset %s", len(columns), dataset_id)
        return len(columns)

    async def search(
        self, dataset_id: str, query: str, top_k: int = 5
    ) -> List[str]:
        """
        Find the top_k most relevant column names for a natural-language query.
        Uses cosine distance via pgvector.
        """
        query_embedding = await embedding_provider.embed(query)
        distance_expr = SchemaEmbedding.embedding.cosine_distance(query_embedding)

        stmt = (
            select(SchemaEmbedding.column_name)
            .where(SchemaEmbedding.dataset_id == dataset_id)
            .order_by(distance_expr.asc())
            .limit(top_k)
        )
        result = await self.db.execute(stmt)
        return [row[0] for row in result.fetchall()]

    async def search_with_details(
        self, dataset_id: str, query: str, top_k: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Find top_k relevant columns returning column_name, text_content, and similarity score.
        """
        query_embedding = await embedding_provider.embed(query)
        distance_expr = SchemaEmbedding.embedding.cosine_distance(query_embedding)

        stmt = (
            select(
                SchemaEmbedding.column_name,
                SchemaEmbedding.text_content,
                (1 - distance_expr).label("similarity"),
            )
            .where(SchemaEmbedding.dataset_id == dataset_id)
            .order_by(distance_expr.asc())
            .limit(top_k)
        )
        result = await self.db.execute(stmt)
        rows = result.fetchall()
        return [
            {
                "column_name": row[0],
                "text_content": row[1],
                "similarity": float(row[2]) if row[2] is not None else 0.0,
            }
            for row in rows
        ]
