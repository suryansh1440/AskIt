# STEP-06 — Auto Data Profiling

---

## ✅ Previous Progress
- ✅ STEP-01: Infrastructure (Postgres, Redis, MinIO)
- ✅ STEP-02: Backend auth
- ✅ STEP-03: Frontend auth UI
- ✅ STEP-04: File upload to MinIO
- ✅ STEP-05: Ingestion → Parquet → DuckDB, dataset status = `ready`

---

## 🎯 Goal
After ingestion, automatically analyze the dataset and produce a **data profile**:
- Row count, column count
- Per-column: type, null %, unique count, min/max, top values
- Detect potential issues: high nulls, duplicate rows, mixed types

This profile is used in two ways:
1. Show the user a "Data Health" summary on the dashboard
2. Feed the profiling data to AI agents in later steps as context

**API added:** `GET /datasets/{id}/profile`

---

## 📐 Design (OOP / SOLID)

### Single Responsibility

`DataProfiler` does ONE thing: analyze a DataFrame and return a profile.
It does NOT know about databases, HTTP, or files.

```
DataProfiler (analysis/profiler.py)
  └── profile(df: pl.DataFrame) → DataProfile

DataProfile (schemas/profile.py)
  ├── row_count
  ├── column_count
  ├── duplicate_rows
  └── columns: List[ColumnProfile]

ColumnProfile
  ├── name, dtype
  ├── null_count, null_pct
  ├── unique_count
  ├── min_value, max_value
  └── top_values: List[str]
```

The `DatasetService` calls `DataProfiler` after ingestion, and saves the result to PostgreSQL.

---

## 📁 Files to Create / Modify

```
backend/
├── app/
│   ├── analysis/
│   │   ├── __init__.py
│   │   └── profiler.py         ← NEW — DataProfiler class
│   │
│   ├── models/
│   │   └── dataset_profile.py  ← NEW — DB model to store profiles
│   │
│   ├── schemas/
│   │   └── profile.py          ← NEW — Pydantic schema for profile response
│   │
│   └── api/
│       └── datasets.py         ← UPDATED — add /profile endpoint
```

---

## 🔨 Implementation

### Step 6.1 — DataProfile schemas `schemas/profile.py`

```python
from pydantic import BaseModel

class ColumnProfile(BaseModel):
    """Statistics for one column in the dataset."""
    name: str
    dtype: str           # "integer", "float", "string", "date", "boolean"
    null_count: int
    null_pct: float      # percentage of nulls, e.g. 12.4
    unique_count: int
    min_value: str | None
    max_value: str | None
    top_values: list[str]   # most common values (up to 5)
    is_likely_id: bool       # True if looks like an ID column
    is_likely_date: bool
    is_likely_numeric_metric: bool

class DataProfile(BaseModel):
    """Full profile for a dataset."""
    dataset_id: str
    row_count: int
    column_count: int
    duplicate_rows: int
    columns: list[ColumnProfile]
    warnings: list[str]    # e.g. "Column 'amount' has 23% nulls"
```

---

### Step 6.2 — DataProfiler `analysis/profiler.py`

```python
import polars as pl
from app.schemas.profile import DataProfile, ColumnProfile

class DataProfiler:
    """
    Analyzes a Polars DataFrame and returns a DataProfile.
    Pure computation — no side effects, no DB, no HTTP.
    Easy to unit test.
    """

    def profile(self, dataset_id: str, df: pl.DataFrame) -> DataProfile:
        row_count = df.height
        column_count = df.width
        duplicate_rows = row_count - df.unique().height

        columns = [self._profile_column(df, col) for col in df.columns]
        warnings = self._generate_warnings(columns, duplicate_rows, row_count)

        return DataProfile(
            dataset_id=dataset_id,
            row_count=row_count,
            column_count=column_count,
            duplicate_rows=duplicate_rows,
            columns=columns,
            warnings=warnings,
        )

    def _profile_column(self, df: pl.DataFrame, col: str) -> ColumnProfile:
        series = df[col]
        null_count = series.null_count()
        null_pct = round((null_count / df.height) * 100, 2) if df.height > 0 else 0
        unique_count = series.n_unique()

        # Get min/max for numeric and date types
        min_val, max_val = None, None
        dtype_str = str(series.dtype).lower()
        if series.dtype in (pl.Int64, pl.Float64, pl.Int32, pl.Float32):
            non_null = series.drop_nulls()
            min_val = str(non_null.min()) if len(non_null) > 0 else None
            max_val = str(non_null.max()) if len(non_null) > 0 else None

        # Top 5 most common values
        top = (
            series.drop_nulls()
            .value_counts()
            .sort("count", descending=True)
            .head(5)
            .select(col)
            .to_series()
            .cast(pl.Utf8)
            .to_list()
        )

        return ColumnProfile(
            name=col,
            dtype=self._normalize_dtype(series.dtype),
            null_count=null_count,
            null_pct=null_pct,
            unique_count=unique_count,
            min_value=min_val,
            max_value=max_val,
            top_values=top,
            is_likely_id=self._is_id(col, series),
            is_likely_date=self._is_date(series),
            is_likely_numeric_metric=self._is_metric(col, series),
        )

    def _normalize_dtype(self, dtype) -> str:
        if dtype in (pl.Int8, pl.Int16, pl.Int32, pl.Int64, pl.UInt8, pl.UInt16, pl.UInt32, pl.UInt64):
            return "integer"
        if dtype in (pl.Float32, pl.Float64):
            return "float"
        if dtype in (pl.Date, pl.Datetime):
            return "date"
        if dtype == pl.Boolean:
            return "boolean"
        return "string"

    def _is_id(self, col: str, series: pl.Series) -> bool:
        """Heuristic: column is an ID if name contains 'id' and uniqueness > 90%."""
        name_hint = "id" in col.lower() or col.lower().endswith("_key")
        uniqueness = series.n_unique() / max(series.len(), 1)
        return name_hint and uniqueness > 0.9

    def _is_date(self, series: pl.Series) -> bool:
        return series.dtype in (pl.Date, pl.Datetime)

    def _is_metric(self, col: str, series: pl.Series) -> bool:
        """Heuristic: likely a metric if it's numeric and name suggests a measure."""
        metric_words = ["amount", "revenue", "sales", "count", "total", "price", "cost", "qty", "quantity"]
        name_hint = any(w in col.lower() for w in metric_words)
        is_numeric = series.dtype in (pl.Int64, pl.Float64, pl.Int32, pl.Float32)
        return is_numeric and name_hint

    def _generate_warnings(
        self, columns: list[ColumnProfile], duplicate_rows: int, row_count: int
    ) -> list[str]:
        warnings = []
        for col in columns:
            if col.null_pct > 20:
                warnings.append(f"Column '{col.name}' has {col.null_pct}% missing values.")
        if duplicate_rows > 0:
            pct = round((duplicate_rows / row_count) * 100, 1)
            warnings.append(f"{duplicate_rows} duplicate rows found ({pct}%).")
        return warnings
```

---

### Step 6.3 — DB model for profiles `models/dataset_profile.py`

```python
import uuid
from sqlalchemy import String, Text, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from datetime import datetime
from app.core.database import Base

class DatasetProfile(Base):
    """
    Stores the JSON profile result for a dataset.
    One profile per dataset (regenerated when data is updated).
    """
    __tablename__ = "dataset_profiles"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    dataset_id: Mapped[str] = mapped_column(String, unique=True, nullable=False, index=True)
    profile_json: Mapped[str] = mapped_column(Text, nullable=False)   # JSON string
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
```

---

### Step 6.4 — Save profile during ingestion

In `services/ingestion_service.py`, after registering DuckDB, add:

```python
from app.analysis.profiler import DataProfiler
from app.models.dataset_profile import DatasetProfile
import json

# After DuckDB registration:
profiler = DataProfiler()
profile = profiler.profile(dataset_id, df)

# Save profile as JSON to PostgreSQL
db_profile = DatasetProfile(
    dataset_id=dataset_id,
    profile_json=profile.model_dump_json(),
)
db.add(db_profile)
await db.commit()
```

---

### Step 6.5 — Add profile endpoint `api/datasets.py`

```python
from app.models.dataset_profile import DatasetProfile
from app.schemas.profile import DataProfile
from sqlalchemy import select

@router.get("/{dataset_id}/profile", response_model=DataProfile)
async def get_dataset_profile(
    dataset_id: str,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Return the data profile for a dataset."""
    # First verify the dataset belongs to this user
    dataset_service = DatasetService(db)
    try:
        await dataset_service.get_dataset(dataset_id, user.id)
    except ValueError:
        raise HTTPException(status_code=404, detail="Dataset not found")

    # Fetch profile
    result = await db.execute(
        select(DatasetProfile).where(DatasetProfile.dataset_id == dataset_id)
    )
    profile_row = result.scalar_one_or_none()
    if not profile_row:
        raise HTTPException(status_code=404, detail="Profile not ready yet")

    return DataProfile.model_validate_json(profile_row.profile_json)
```

---

### Step 6.6 — Run Alembic migration

```bash
alembic revision --autogenerate -m "add dataset_profiles table"
alembic upgrade head
```

---

## ✔️ Verification

```bash
# 1. Upload a CSV file and wait for it to become "ready"
# 2. Fetch its profile

curl http://localhost:8000/datasets/{dataset_id}/profile \
  -H "Authorization: Bearer $TOKEN"
```

Expected response (sample):
```json
{
  "dataset_id": "abc-123",
  "row_count": 5000,
  "column_count": 8,
  "duplicate_rows": 12,
  "columns": [
    {
      "name": "order_date",
      "dtype": "date",
      "null_count": 0,
      "null_pct": 0.0,
      "unique_count": 365,
      "is_likely_date": true,
      ...
    },
    {
      "name": "revenue",
      "dtype": "float",
      "null_count": 45,
      "null_pct": 0.9,
      "min_value": "10.5",
      "max_value": "98420.0",
      "is_likely_numeric_metric": true,
      ...
    }
  ],
  "warnings": [
    "12 duplicate rows found (0.2%)."
  ]
}
```

| Check | Expected |
|---|---|
| `/datasets/{id}/profile` | Returns profile JSON |
| `row_count` | Matches actual CSV rows |
| `warnings` | Lists high-null columns |
| `is_likely_date` | True for date columns |
| `is_likely_numeric_metric` | True for revenue/sales columns |

---

## 📝 Notes
- `DataProfiler` is 100% pure Python/Polars — no DB calls, no HTTP. This makes it trivially testable.
- The `warnings` list is shown to the user before they query the data, so they know about data quality issues upfront.
- The `is_likely_*` flags from profiling feed directly into STEP-07 (Semantic Layer) to auto-classify columns as metrics, dimensions, or identifiers.
- In the future, profiling can be re-run on demand when data is re-uploaded.
