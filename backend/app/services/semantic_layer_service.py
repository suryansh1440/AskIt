import re
import json
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.schemas.profile import DataProfile, ColumnProfile
from app.schemas.semantic import SemanticLayer, SemanticColumn
from app.models.semantic_layer import DatasetSemanticLayer


class SemanticLayerGenerator:
    """
    Automatically classifies dataset columns into analytical semantic roles
    (metric, dimension, date, identifier, text) using structural and statistical heuristics.
    """

    def generate(self, profile: DataProfile) -> SemanticLayer:
        columns = [self._classify(col) for col in profile.columns]
        return SemanticLayer(dataset_id=profile.dataset_id, columns=columns)

    def _classify(self, col: ColumnProfile) -> SemanticColumn:
        """Apply deterministic heuristics to derive business meaning from statistical profile."""
        name = col.name
        label = self._humanize(name)

        # 1. Identifier heuristic
        if col.is_likely_id:
            return SemanticColumn(
                name=name,
                label=label,
                description=f"Unique identifier / reference key: {name}",
                column_type="identifier",
                aggregation="none",
                is_verified=False,
            )

        # 2. Date / Temporal heuristic
        if col.is_likely_date or col.dtype == "date":
            return SemanticColumn(
                name=name,
                label=label,
                description=f"Temporal timestamp / date dimension",
                column_type="date",
                aggregation="none",
                is_verified=False,
            )

        # 3. Numeric Metric heuristic
        if col.is_likely_numeric_metric or col.dtype in ("integer", "float"):
            # Determine best default aggregation (avg for rates/percentages, sum for amounts/counts)
            col_lower = name.lower()
            is_rate = any(w in col_lower for w in ["rate", "pct", "percent", "ratio", "score", "avg", "margin"])
            agg = "avg" if is_rate else "sum"

            return SemanticColumn(
                name=name,
                label=label,
                description=f"Quantifiable numeric metric ({agg.upper()} by default)",
                column_type="metric",
                aggregation=agg,
                is_verified=False,
            )

        # 4. Categorical Dimension (low cardinality string)
        if col.unique_count <= 50:
            return SemanticColumn(
                name=name,
                label=label,
                description=f"Categorical dimension with {col.unique_count} unique values",
                column_type="dimension",
                aggregation="none",
                is_verified=False,
            )

        # 5. Free-form text / High cardinality descriptor
        return SemanticColumn(
            name=name,
            label=label,
            description=f"Descriptive text attribute",
            column_type="text",
            aggregation="none",
            is_verified=False,
        )

    def _humanize(self, name: str) -> str:
        """Convert snake_case, camelCase, or hyphenated names into clean Title Case labels."""
        # Replace underscores, hyphens, and dots with spaces
        s = re.sub(r"[_\-\.]+", " ", name)
        # Insert space before camelCase capitals
        s = re.sub(r"([a-z])([A-Z])", r"\1 \2", s)
        # Clean multiple spaces and title case
        return " ".join(word.capitalize() for word in s.split())


class SemanticLayerService:
    """Business logic and CRUD operations for dataset semantic layers."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def generate_and_save(self, profile: DataProfile) -> SemanticLayer:
        """Auto-generate and persist the semantic business definitions for a dataset."""
        generator = SemanticLayerGenerator()
        layer = generator.generate(profile)

        # Upsert into PostgreSQL
        result = await self.db.execute(
            select(DatasetSemanticLayer).where(
                DatasetSemanticLayer.dataset_id == profile.dataset_id
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            existing.layer_json = layer.model_dump_json()
        else:
            new_record = DatasetSemanticLayer(
                dataset_id=profile.dataset_id,
                layer_json=layer.model_dump_json(),
            )
            self.db.add(new_record)

        await self.db.commit()

        # Trigger pgvector schema embeddings
        try:
            from app.retrieval.schema_retrieval import SchemaRetrievalService
            retrieval = SchemaRetrievalService(self.db)
            await retrieval.embed_schema(profile.dataset_id, layer)
        except Exception as e:
            # Don't fail the whole operation if embeddings fail (e.g. no API key configured yet)
            pass

        return layer

    async def get(self, dataset_id: str) -> SemanticLayer | None:
        """Retrieve stored semantic definitions for a dataset."""
        result = await self.db.execute(
            select(DatasetSemanticLayer).where(
                DatasetSemanticLayer.dataset_id == dataset_id
            )
        )
        row = result.scalar_one_or_none()
        if not row:
            return None
        return SemanticLayer.model_validate_json(row.layer_json)

    async def update(
        self,
        dataset_id: str,
        columns: list[SemanticColumn],
        sample_questions: list[str] | None = None,
    ) -> SemanticLayer:
        """Save user verified or edited semantic definitions and update embeddings."""
        result = await self.db.execute(
            select(DatasetSemanticLayer).where(
                DatasetSemanticLayer.dataset_id == dataset_id
            )
        )
        row = result.scalar_one_or_none()

        existing_questions = []
        if row:
            try:
                parsed_existing = json.loads(row.layer_json)
                existing_questions = parsed_existing.get("sample_questions", [])
            except Exception:
                pass

        final_questions = sample_questions if sample_questions is not None else existing_questions

        # Mark columns as verified when explicitly saved by user
        verified_columns = [
            SemanticColumn(
                name=col.name,
                label=col.label,
                description=col.description,
                column_type=col.column_type,
                aggregation=col.aggregation,
                aliases=col.aliases if hasattr(col, "aliases") and col.aliases else [],
                is_verified=True,
            )
            for col in columns
        ]

        updated = SemanticLayer(
            dataset_id=dataset_id,
            columns=verified_columns,
            sample_questions=final_questions,
        )

        if row:
            row.layer_json = updated.model_dump_json()
        else:
            new_record = DatasetSemanticLayer(
                dataset_id=dataset_id,
                layer_json=updated.model_dump_json(),
            )
            self.db.add(new_record)

        await self.db.commit()

        # Update pgvector embeddings for search
        try:
            from app.retrieval.schema_retrieval import SchemaRetrievalService
            retrieval = SchemaRetrievalService(self.db)
            await retrieval.embed_schema(dataset_id, updated)
        except Exception as e:
            pass

        return updated
