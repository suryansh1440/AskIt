# STEP-08 — Schema RAG (pgvector Embeddings)

---

## ✅ Previous Progress
- ✅ STEP-01–03: Infrastructure + auth
- ✅ STEP-04: File upload
- ✅ STEP-05: Ingestion → Parquet → DuckDB
- ✅ STEP-06: Data profiling
- ✅ STEP-07: Auto semantic layer (column types + meanings)

---

## 🎯 Goal
Enable **semantic search over schema** so the AI agent can find the right tables/columns for any question — even when the user's words don't match the column names exactly.

Example:
> User asks: "What is our monthly revenue by area?"
> System must find: `net_amt`, `txn_dt`, `rgn_cd`

We do this by:
1. Embedding every column's semantic description into a vector
2. Storing in PostgreSQL + pgvector
3. When a question comes in, embed the question → find the closest columns

**APIs added:**
- (Internal only, called by agents in STEP-09 and STEP-12)

---

## 📐 Design (OOP / SOLID)

### Dependency Inversion — EmbeddingProvider

The schema retrieval layer never knows which LLM/embedding model is used.
It depends on an abstract `EmbeddingProvider`:

```
EmbeddingProvider (abstract)
       ↓
OpenAIEmbeddingProvider   (text-embedding-3-small)
OllamaEmbeddingProvider   (local models, future)
```

### Classes

```
EmbeddingProvider (retrieval/embeddings.py)
  └── embed(text: str) → List[float]

SchemaEmbeddingService (retrieval/schema.py)
  ├── embed_dataset(dataset_id, semantic_layer) → stores vectors
  └── search(dataset_id, query, top_k) → List[SemanticColumn]
```

---

## 📁 Files to Create

```
backend/
├── app/
│   ├── retrieval/
│   │   ├── __init__.py
│   │   ├── embeddings.py        ← EmbeddingProvider + OpenAI impl
│   │   └── schema_retrieval.py  ← embed schema + semantic search
│   │
│   └── models/
│       └── schema_embedding.py  ← DB model (column embeddings)
```

---

## 🔨 Implementation

### Step 8.1 — Update `requirements.txt`

```
openai==1.51.0
pgvector==0.3.2
```

Also update `.env.example`:
```env
OPENAI_API_KEY=sk-...
EMBEDDING_MODEL=text-embedding-3-small
```

Update `config.py`:
```python
OPENAI_API_KEY: str = ""
EMBEDDING_MODEL: str = "text-embedding-3-small"
```

---

### Step 8.2 — Enable pgvector extension

Run once in PostgreSQL:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Or add to Alembic migration:
```python
from alembic import op
def upgrade():
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")
```

---

### Step 8.3 — Embedding provider `retrieval/embeddings.py`

```python
from abc import ABC, abstractmethod
from openai import AsyncOpenAI
from app.config import settings

class EmbeddingProvider(ABC):
    """
    Abstract interface for embedding text into vectors.
    Swap OpenAI → local model without changing retrieval code.
    """

    @abstractmethod
    async def embed(self, text: str) -> list[float]:
        """Embed a single string into a float vector."""
        pass

    @abstractmethod
    async def embed_batch(self, texts: list[str]) -> list[list[float]]:
        """Embed multiple strings at once (more efficient)."""
        pass


class OpenAIEmbeddingProvider(EmbeddingProvider):
    """Uses OpenAI text-embedding-3-small (1536 dimensions, fast + cheap)."""

    def __init__(self):
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        self.model = settings.EMBEDDING_MODEL

    async def embed(self, text: str) -> list[float]:
        response = await self.client.embeddings.create(
            input=[text], model=self.model
        )
        return response.data[0].embedding

    async def embed_batch(self, texts: list[str]) -> list[list[float]]:
        response = await self.client.embeddings.create(
            input=texts, model=self.model
        )
        return [item.embedding for item in response.data]


# Shared singleton
embedding_provider = OpenAIEmbeddingProvider()
```

---

### Step 8.4 — DB model `models/schema_embedding.py`

```python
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
```

---

### Step 8.5 — Schema retrieval service `retrieval/schema_retrieval.py`

```python
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text, delete
from app.models.schema_embedding import SchemaEmbedding
from app.retrieval.embeddings import embedding_provider
from app.schemas.semantic import SemanticLayer, SemanticColumn

class SchemaRetrievalService:
    """
    Embeds dataset schema into pgvector and provides semantic search.

    Usage:
      1. Call `embed_schema(dataset_id, layer)` once after semantic layer is created.
      2. Call `search(dataset_id, query, top_k)` to find relevant columns.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def embed_schema(self, dataset_id: str, layer: SemanticLayer) -> None:
        """
        Create vector embeddings for every column in the semantic layer.
        Stored in pgvector for fast semantic search.
        """
        # Clear existing embeddings for this dataset first
        await self.db.execute(
            delete(SchemaEmbedding).where(SchemaEmbedding.dataset_id == dataset_id)
        )

        # Build text representations for each column
        texts = []
        columns = layer.columns
        for col in columns:
            # Build a rich text description that captures:
            # column name, label, type, description, aggregation
            text_repr = (
                f"Column: {col.name}. "
                f"Label: {col.label}. "
                f"Type: {col.column_type}. "
                f"Description: {col.description}. "
                f"Aggregation: {col.aggregation or 'none'}."
            )
            texts.append(text_repr)

        # Batch embed all columns in one API call
        embeddings = await embedding_provider.embed_batch(texts)

        # Save to DB
        for col, text_repr, emb in zip(columns, texts, embeddings):
            record = SchemaEmbedding(
                dataset_id=dataset_id,
                column_name=col.name,
                text_content=text_repr,
                embedding=emb,
            )
            self.db.add(record)

        await self.db.commit()

    async def search(
        self, dataset_id: str, query: str, top_k: int = 5
    ) -> list[SemanticColumn]:
        """
        Find the top_k most relevant columns for a natural-language query.
        Uses cosine similarity via pgvector.
        """
        # Embed the user query
        query_embedding = await embedding_provider.embed(query)

        # Vector similarity search using pgvector cosine distance
        result = await self.db.execute(
            text("""
                SELECT column_name, text_content,
                       1 - (embedding <=> :query_vec::vector) AS similarity
                FROM schema_embeddings
                WHERE dataset_id = :dataset_id
                ORDER BY embedding <=> :query_vec::vector
                LIMIT :top_k
            """),
            {
                "query_vec": str(query_embedding),
                "dataset_id": dataset_id,
                "top_k": top_k,
            },
        )
        rows = result.fetchall()
        return [row.column_name for row in rows]
```

---

### Step 8.6 — Trigger embedding after semantic layer creation

In `services/ingestion_service.py`, after saving the semantic layer, add:

```python
from app.retrieval.schema_retrieval import SchemaRetrievalService

# After semantic layer generation:
schema_retrieval = SchemaRetrievalService(db)
await schema_retrieval.embed_schema(dataset_id, layer)
```

---

### Step 8.7 — Alembic migration

```bash
# First make sure pgvector extension is created (see Step 8.2)
alembic revision --autogenerate -m "add schema_embeddings table"
alembic upgrade head
```

---

## ✔️ Verification

### Manual test in Python:

```python
# Run this as a standalone script to verify embeddings work
import asyncio
from app.core.database import AsyncSessionLocal
from app.retrieval.schema_retrieval import SchemaRetrievalService

async def test():
    async with AsyncSessionLocal() as db:
        service = SchemaRetrievalService(db)
        # Replace with a real dataset_id from your DB
        results = await service.search(
            dataset_id="your-dataset-id",
            query="monthly revenue by region",
            top_k=5,
        )
        print("Relevant columns:", results)

asyncio.run(test())
```

Expected output:
```
Relevant columns: ['revenue', 'order_date', 'region']
```

| Check | Expected |
|---|---|
| After ingestion, `schema_embeddings` table has rows | ✅ |
| Query "revenue" returns `net_amt` or `revenue` column | ✅ |
| Query "when was order placed" returns date column | ✅ |
| Query "where is the customer from" returns region/location column | ✅ |
| Querying a dataset you don't own | Returns nothing (filtered by dataset_id) |

---

## 📝 Notes
- `text-embedding-3-small` costs ~$0.02 per million tokens — embedding a 50-column schema costs fractions of a cent.
- The HNSW index makes search ~10ms even with millions of embeddings.
- The embeddings need to be re-generated when the user updates the semantic layer (mark as dirty + re-embed).
- In STEP-12, `SchemaRetrievalService.search()` is called by the Schema Agent before SQL generation — this is the core of CHESS-style schema reduction.
- Later: add value-level embeddings (actual data values) so the AI can understand "Apple" = specific customer name.
