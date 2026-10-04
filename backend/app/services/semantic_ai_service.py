import json
import logging
import os
from pathlib import Path
from openai import AsyncOpenAI
from app.config import settings
from app.engines.duckdb_engine import DuckDBEngine
from app.models.dataset import Dataset
from app.models.semantic_layer import DatasetSemanticLayer
from app.schemas.semantic import SemanticColumn, SemanticLayer
from app.services.storage_service import storage_service
from app.connectors import get_connector
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are an expert Data Architect and Analytics Engineer.
Analyze the dataset structure and sample data provided, and return an enhanced Semantic Business Dictionary for analytics and natural language Text-to-SQL querying.

For EVERY column in the dataset, output:
- "name": Exact column name from the table.
- "label": Clean, human-friendly Title Case business label.
- "description": Clear business meaning and context of this column.
- "column_type": Exactly one of: "metric" (quantifiable numeric measure), "dimension" (categorical attribute/grouping), "identifier" (ID, code, key), "date" (date or timestamp), "text" (free-form long string).
- "aggregation": Exactly one of: "sum", "avg", "count", "max", "min", "none". Default to "sum" for revenue/amount/quantities, "avg" for rates/percentages/unit prices, "none" for dimensions/ids/dates/texts.
- "aliases": Array of 2-5 common natural language business synonyms, acronyms, or alternate phrasing (e.g., ["buyer", "client", "purchaser"] for customer).

Also generate:
- "sample_questions": Array of 3 to 5 high-impact, realistic business questions that can be answered directly using this dataset (e.g. "What are the top 5 products by total sales?", "What is the monthly active customer trend?").

Output MUST be a valid JSON object matching this structure:
{
  "columns": [
    {
      "name": "col_name",
      "label": "Col Label",
      "description": "Business explanation...",
      "column_type": "metric",
      "aggregation": "sum",
      "aliases": ["synonym1", "synonym2"]
    }
  ],
  "sample_questions": [
    "Question 1?",
    "Question 2?",
    "Question 3?"
  ]
}
"""


class SemanticAIService:
    """Service to automatically enrich dataset semantic layer using OpenAI."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.duckdb = DuckDBEngine()

    async def enrich_dataset(self, dataset: Dataset) -> SemanticLayer:
        """Fetch sample data and call OpenAI to enrich column semantics, aliases, and sample questions."""
        api_key = settings.OPENAI_API_KEY
        if not api_key:
            raise ValueError(
                "OPENAI_API_KEY is not configured in backend/.env. Please add your OpenAI API key to enable AI Copilot."
            )

        # 1. Fetch sample rows and column types from DuckDB (with automatic hydration from storage)
        sample_rows = []
        columns_info = []

        table_name = dataset.duckdb_table or f"dataset_{dataset.id.replace('-', '_')}"

        if not self.duckdb.is_table_queryable(table_name):
            # Hydrate persistent parquet file from MinIO storage
            try:
                parquet_dir = Path("data/parquet")
                parquet_dir.mkdir(parents=True, exist_ok=True)
                local_path = parquet_dir / f"{table_name}.parquet"

                if dataset.parquet_key:
                    parquet_bytes = await storage_service.download(dataset.parquet_key)
                    with open(local_path, "wb") as f:
                        f.write(parquet_bytes)
                    self.duckdb.register_parquet(table_name, str(local_path))
                elif dataset.file_key:
                    raw_bytes = await storage_service.download(dataset.file_key)
                    connector = get_connector(dataset.file_type)
                    df = connector.read(raw_bytes)
                    df.write_parquet(local_path)
                    self.duckdb.register_parquet(table_name, str(local_path))
            except Exception as e:
                logger.error(f"Failed to hydrate DuckDB table {table_name} from storage: {e}")

        try:
            if self.duckdb.is_table_queryable(table_name):
                sample_rows = self.duckdb.execute(f'SELECT * FROM "{table_name}" LIMIT 5')
                columns_info = self.duckdb.get_schema(table_name)
        except Exception as e:
            logger.error(f"Failed to query DuckDB table {table_name}: {e}")

        prompt_payload = {
            "dataset_name": dataset.name,
            "original_filename": dataset.original_filename,
            "row_count": dataset.row_count,
            "column_count": dataset.column_count,
            "columns": columns_info,
            "sample_rows_preview": sample_rows[:5],
        }

        user_message = f"Please analyze this dataset and return the enriched semantic layer JSON:\n{json.dumps(prompt_payload, default=str, indent=2)}"

        # 2. Call OpenAI
        client = AsyncOpenAI(api_key=api_key)
        model = settings.OPENAI_MODEL or "gpt-4o-mini"

        logger.info(f"Calling OpenAI ({model}) to enrich semantic layer for dataset {dataset.id}")

        response = await client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
            response_format={"type": "json_object"},
            temperature=0.2,
        )

        content = response.choices[0].message.content
        if not content:
            raise ValueError("OpenAI returned an empty response.")

        parsed = json.loads(content)
        raw_columns = parsed.get("columns", [])
        sample_questions = parsed.get("sample_questions", [])

        # Validate and construct SemanticColumn objects
        enriched_columns: list[SemanticColumn] = []
        for col in raw_columns:
            enriched_columns.append(
                SemanticColumn(
                    name=col.get("name", ""),
                    label=col.get("label", col.get("name", "")),
                    description=col.get("description", ""),
                    column_type=col.get("column_type", "dimension"),
                    aggregation=col.get("aggregation", "none"),
                    aliases=col.get("aliases", []),
                    is_verified=True,  # Mark as AI enriched / ready for user confirmation
                )
            )

        layer = SemanticLayer(
            dataset_id=dataset.id,
            columns=enriched_columns,
            sample_questions=sample_questions,
        )

        # 3. Persist to PostgreSQL
        result = await self.db.execute(
            select(DatasetSemanticLayer).where(DatasetSemanticLayer.dataset_id == dataset.id)
        )
        existing = result.scalar_one_or_none()

        if existing:
            existing.layer_json = layer.model_dump_json()
        else:
            new_record = DatasetSemanticLayer(
                dataset_id=dataset.id,
                layer_json=layer.model_dump_json(),
            )
            self.db.add(new_record)

        await self.db.commit()
        logger.info(f"OpenAI enriched semantic layer saved for dataset {dataset.id} with {len(enriched_columns)} columns and {len(sample_questions)} sample questions.")

        # Update pgvector embeddings for search
        try:
            from app.retrieval.schema_retrieval import SchemaRetrievalService
            retrieval = SchemaRetrievalService(self.db)
            await retrieval.embed_schema(dataset.id, layer)
        except Exception as e:
            logger.warning(f"Could not update schema embeddings for {dataset.id}: {e}")

        return layer
