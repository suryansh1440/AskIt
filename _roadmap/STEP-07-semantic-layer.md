# STEP-07 — Auto Semantic Layer

---

## ✅ Previous Progress
- ✅ STEP-01–03: Infrastructure + auth
- ✅ STEP-04: File upload to MinIO
- ✅ STEP-05: Ingestion → Parquet → DuckDB
- ✅ STEP-06: Data profiling (row count, column stats, warnings)

---

## 🎯 Goal
Build a **Semantic Layer** that automatically understands what each column *means*:
- `revenue` → it's a **metric** (SUM it)
- `order_date` → it's a **dimension/date** (filter/group by it)
- `customer_id` → it's an **identifier** (don't aggregate it)
- `region` → it's a **categorical dimension** (group by it)

After this step:
- Semantic layer is auto-generated from data profile
- User can view and edit it (confirm or correct AI's classification)
- It's stored in PostgreSQL and used by query agents in STEP-09

**APIs added:**
- `GET /datasets/{id}/semantic-layer` — get the layer
- `PUT /datasets/{id}/semantic-layer` — user edits/confirms it

---

## 📐 Design (OOP / SOLID)

### What is the Semantic Layer?

Think of it as a "business dictionary" for your data:

```
Raw column name → business meaning
─────────────────────────────────────────
cust_id          → Customer ID (identifier)
txn_dt           → Transaction Date (date dimension)
net_amt          → Net Revenue (numeric metric, aggregation: SUM)
rgn_nm           → Region (categorical dimension)
```

The AI agent uses this layer to translate:
> "What was our revenue last month by region?"

into correct SQL, knowing that:
- `revenue` = `SUM(net_amt)`
- `last month` = `WHERE txn_dt >= ...`
- `by region` = `GROUP BY rgn_nm`

### Classes

```
SemanticLayerGenerator (services/semantic_layer.py)
  └── generate(profile: DataProfile) → SemanticLayer

SemanticLayer (schemas/semantic.py)
  ├── dataset_id
  └── columns: List[SemanticColumn]

SemanticColumn (schemas/semantic.py)
  ├── name (original column name)
  ├── label (human-friendly name)
  ├── description (what it means)
  ├── column_type: Literal["metric", "dimension", "identifier", "date", "unknown"]
  ├── aggregation: Literal["sum", "avg", "count", "none"] | None
  └── is_verified (True if user confirmed it)
```

---

## 📁 Files to Create / Modify

```
backend/
├── app/
│   ├── schemas/
│   │   └── semantic.py              ← NEW — Pydantic schemas
│   │
│   ├── models/
│   │   └── semantic_layer.py        ← NEW — DB model
│   │
│   ├── services/
│   │   └── semantic_layer_service.py ← NEW — generator + CRUD
│   │
│   └── api/
│       └── datasets.py              ← UPDATED — add semantic layer endpoints
```

---

## 🔨 Implementation

### Step 7.1 — Semantic schemas `schemas/semantic.py`

```python
from pydantic import BaseModel
from typing import Literal

class SemanticColumn(BaseModel):
    """
    Business meaning of one column in the dataset.
    Generated automatically, editable by user.
    """
    name: str                        # original column name in DB
    label: str                       # human-readable label, e.g. "Net Revenue"
    description: str                 # what it means
    column_type: Literal["metric", "dimension", "identifier", "date", "text", "unknown"]
    aggregation: Literal["sum", "avg", "count", "max", "min", "none"] | None = None
    is_verified: bool = False        # True when user has confirmed this classification

class SemanticLayer(BaseModel):
    """Full semantic layer for a dataset."""
    dataset_id: str
    columns: list[SemanticColumn]

class UpdateSemanticLayerRequest(BaseModel):
    """Request body when user edits the semantic layer."""
    columns: list[SemanticColumn]
```

---

### Step 7.2 — DB model `models/semantic_layer.py`

```python
import uuid
from sqlalchemy import String, Text, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime
from app.core.database import Base

class DatasetSemanticLayer(Base):
    """
    Stores the semantic layer JSON for a dataset.
    One per dataset — updated when user edits or re-ingests.
    """
    __tablename__ = "dataset_semantic_layers"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    dataset_id: Mapped[str] = mapped_column(String, unique=True, nullable=False, index=True)
    layer_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
```

---

### Step 7.3 — Semantic layer generator `services/semantic_layer_service.py`

```python
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.schemas.profile import DataProfile
from app.schemas.semantic import SemanticLayer, SemanticColumn
from app.models.semantic_layer import DatasetSemanticLayer

class SemanticLayerGenerator:
    """
    Automatically classifies dataset columns into semantic types.
    Uses heuristics from the data profile.
    No AI calls here — rule-based for speed and reliability.
    (AI-assisted generation can be added later as an upgrade.)
    """

    def generate(self, profile: DataProfile) -> SemanticLayer:
        columns = [self._classify(col) for col in profile.columns]
        return SemanticLayer(dataset_id=profile.dataset_id, columns=columns)

    def _classify(self, col) -> SemanticColumn:
        """Apply heuristics to classify a column."""

        if col.is_likely_id:
            return SemanticColumn(
                name=col.name,
                label=self._humanize(col.name),
                description=f"Identifier column: {col.name}",
                column_type="identifier",
                aggregation="none",
            )

        if col.is_likely_date or col.dtype == "date":
            return SemanticColumn(
                name=col.name,
                label=self._humanize(col.name),
                description=f"Date/time column",
                column_type="date",
                aggregation="none",
            )

        if col.is_likely_numeric_metric:
            return SemanticColumn(
                name=col.name,
                label=self._humanize(col.name),
                description=f"Numeric metric — sum by default",
                column_type="metric",
                aggregation="sum",
            )

        if col.dtype in ("integer", "float"):
            return SemanticColumn(
                name=col.name,
                label=self._humanize(col.name),
                description=f"Numeric value",
                column_type="metric",
                aggregation="sum",
            )

        if col.unique_count <= 50:
            # Low cardinality string → categorical dimension
            return SemanticColumn(
                name=col.name,
                label=self._humanize(col.name),
                description=f"Categorical dimension ({col.unique_count} unique values)",
                column_type="dimension",
                aggregation="none",
            )

        return SemanticColumn(
            name=col.name,
            label=self._humanize(col.name),
            description="Text or high-cardinality column",
            column_type="text",
            aggregation="none",
        )

    def _humanize(self, name: str) -> str:
        """Convert snake_case column name to Title Case label."""
        return name.replace("_", " ").title()


class SemanticLayerService:
    """CRUD operations for the semantic layer."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def generate_and_save(self, profile: DataProfile) -> SemanticLayer:
        """Auto-generate and save the semantic layer for a dataset."""
        generator = SemanticLayerGenerator()
        layer = generator.generate(profile)

        # Upsert into DB
        result = await self.db.execute(
            select(DatasetSemanticLayer).where(
                DatasetSemanticLayer.dataset_id == profile.dataset_id
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            existing.layer_json = layer.model_dump_json()
        else:
            new_row = DatasetSemanticLayer(
                dataset_id=profile.dataset_id,
                layer_json=layer.model_dump_json(),
            )
            self.db.add(new_row)

        await self.db.commit()
        return layer

    async def get(self, dataset_id: str) -> SemanticLayer | None:
        result = await self.db.execute(
            select(DatasetSemanticLayer).where(
                DatasetSemanticLayer.dataset_id == dataset_id
            )
        )
        row = result.scalar_one_or_none()
        if not row:
            return None
        return SemanticLayer.model_validate_json(row.layer_json)

    async def update(self, dataset_id: str, columns: list[SemanticColumn]) -> SemanticLayer:
        """Save user's edits to the semantic layer."""
        result = await self.db.execute(
            select(DatasetSemanticLayer).where(
                DatasetSemanticLayer.dataset_id == dataset_id
            )
        )
        row = result.scalar_one_or_none()
        if not row:
            raise ValueError("Semantic layer not found")

        updated = SemanticLayer(dataset_id=dataset_id, columns=columns)
        row.layer_json = updated.model_dump_json()
        await self.db.commit()
        return updated
```

---

### Step 7.4 — Trigger semantic layer generation in ingestion

In `services/ingestion_service.py`, after saving the profile, add:

```python
from app.services.semantic_layer_service import SemanticLayerService
from app.schemas.profile import DataProfile

# After profiling:
semantic_service = SemanticLayerService(db)
await semantic_service.generate_and_save(profile)
```

---

### Step 7.5 — API endpoints in `api/datasets.py`

```python
from app.services.semantic_layer_service import SemanticLayerService
from app.schemas.semantic import SemanticLayer, UpdateSemanticLayerRequest

@router.get("/{dataset_id}/semantic-layer", response_model=SemanticLayer)
async def get_semantic_layer(
    dataset_id: str,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Return the auto-generated (or user-edited) semantic layer."""
    # Verify ownership
    await DatasetService(db).get_dataset(dataset_id, user.id)

    service = SemanticLayerService(db)
    layer = await service.get(dataset_id)
    if not layer:
        raise HTTPException(status_code=404, detail="Semantic layer not ready yet")
    return layer


@router.put("/{dataset_id}/semantic-layer", response_model=SemanticLayer)
async def update_semantic_layer(
    dataset_id: str,
    body: UpdateSemanticLayerRequest,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Allow user to correct the semantic layer classification."""
    await DatasetService(db).get_dataset(dataset_id, user.id)

    service = SemanticLayerService(db)
    try:
        return await service.update(dataset_id, body.columns)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
```

---

### Step 7.6 — Alembic migration

```bash
alembic revision --autogenerate -m "add dataset_semantic_layers table"
alembic upgrade head
```

---

## ✔️ Verification

```bash
# 1. Upload + ingest a file, wait for status = ready
# 2. Fetch semantic layer

curl http://localhost:8000/datasets/{dataset_id}/semantic-layer \
  -H "Authorization: Bearer $TOKEN"
```

Expected (for a sales CSV with columns: order_date, region, revenue, customer_id):
```json
{
  "dataset_id": "abc-123",
  "columns": [
    {"name": "order_date", "label": "Order Date", "column_type": "date", "aggregation": "none", "is_verified": false},
    {"name": "region",     "label": "Region",     "column_type": "dimension", "aggregation": "none", "is_verified": false},
    {"name": "revenue",    "label": "Revenue",    "column_type": "metric", "aggregation": "sum", "is_verified": false},
    {"name": "customer_id","label": "Customer Id","column_type": "identifier", "aggregation": "none", "is_verified": false}
  ]
}
```

```bash
# 3. User corrects "revenue" label and marks it verified
curl -X PUT http://localhost:8000/datasets/{dataset_id}/semantic-layer \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "columns": [
      {"name": "revenue", "label": "Net Revenue", "column_type": "metric", "aggregation": "sum", "is_verified": true, "description": "Net revenue after returns"}
    ]
  }'
```

| Check | Expected |
|---|---|
| Semantic layer auto-generated after ingestion | ✅ |
| `order_date` → type `date` | ✅ |
| `revenue` → type `metric`, aggregation `sum` | ✅ |
| `customer_id` → type `identifier` | ✅ |
| User PUT updates layer | ✅ |
| `is_verified: true` after user edit | ✅ |

---

## 📝 Notes
- This semantic layer is what prevents the AI from writing `SELECT customer_id, AVG(customer_id)` — it knows identifiers aren't aggregated.
- The `is_verified` flag lets you show users a "Review your data definitions" prompt before querying.
- In a future step (STEP-12), the LangGraph agent will load this layer as context before generating SQL.
- Later enhancement: use an LLM to generate richer descriptions and detect synonyms (e.g., "sales" = "revenue").
