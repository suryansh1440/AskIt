import uuid
from sqlalchemy import String, Text, Index
from sqlalchemy.orm import Mapped, mapped_column
from pgvector.sqlalchemy import Vector
from app.core.database import Base

EMBEDDING_DIM = 1536  # text-embedding-3-small dimension


class SchemaEmbedding(Base):
    """
    Stores a vector embedding for each column in a dataset's semantic layer.
    Used for semantic search: find relevant columns for a user's question.
    """
    __tablename__ = "schema_embeddings"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    dataset_id: Mapped[str] = mapped_column(String, nullable=False, index=True)
    column_name: Mapped[str] = mapped_column(String(255), nullable=False)
    text_content: Mapped[str] = mapped_column(Text, nullable=False)  # what was embedded
    embedding: Mapped[list] = mapped_column(Vector(EMBEDDING_DIM), nullable=False)

    __table_args__ = (
        # HNSW index for fast approximate nearest-neighbor search
        Index(
            "idx_schema_embedding_hnsw",
            "embedding",
            postgresql_using="hnsw",
            postgresql_with={"m": 16, "ef_construction": 64},
            postgresql_ops={"embedding": "vector_cosine_ops"},
        ),
    )
