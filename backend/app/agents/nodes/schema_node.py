import logging
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.dataset import Dataset
from app.models.dataset_profile import DatasetProfile
from app.schemas.profile import DataProfile
from app.services.semantic_layer_service import SemanticLayerService
from app.retrieval.schema_retrieval import SchemaRetrievalService
from app.engines.duckdb_engine import ensure_dataset_in_duckdb
from app.core.socket_manager import emit_progress

from app.models.data_source import DataSource
from app.services.data_source_service import DataSourceService

logger = logging.getLogger(__name__)


async def schema_node(state: dict) -> dict:
    """
    Node 1 (Schema & Context Retrieval):
    1. Loads dataset / database schema definitions.
    2. Identifies relevant tables and columns for user's question.
    3. Formats concise, rich dialect-aware schema context for the SQL generator LLM.
    """
    if state.get("error"):
        return state

    job_id = state.get("job_id")
    dataset_id = state.get("dataset_id")
    source_id = state.get("source_id")
    user_id = state.get("user_id")
    question = state.get("question", "")
    # Use decontextualised question for semantic search if available (Step 2)
    effective_question = state.get("resolved_question") or question

    await emit_progress(job_id, "schema", "Retrieving database schema & table context...")

    if not dataset_id and not source_id:
        return {**state, "error": "Neither dataset_id nor source_id provided in query request."}

    # ==========================================
    # Branch A: Live Database (PostgreSQL / MySQL)
    # ==========================================
    if source_id:
        async with AsyncSessionLocal() as db:
            res = await db.execute(
                select(DataSource).where(
                    DataSource.id == source_id,
                    DataSource.user_id == user_id,
                )
            )
            source = res.scalar_one_or_none()
            if not source:
                return {**state, "error": f"Live data source '{source_id}' not found."}

            try:
                ds_service = DataSourceService(db)
                columns_meta = await ds_service.get_schema(source_id, user_id)
            except Exception as e:
                return {**state, "error": f"Failed to introspect database schema: {str(e)}"}

            if not columns_meta:
                return {**state, "error": f"No user tables found in database '{source.database_name}'."}

            # Group columns by table_name
            tables_map: dict[str, list[dict]] = {}
            for col in columns_meta:
                tbl = col.get("table_name", "")
                tables_map.setdefault(tbl, []).append(col)

            raw_type = source.source_type.value if hasattr(source.source_type, "value") else str(source.source_type)
            dialect = raw_type.lower().replace("datasourcetype.", "")  # "postgresql" or "mysql"
            allowed_tables = list(tables_map.keys())

            schema_lines = [
                f"Database Engine: {dialect.upper()}",
                f"Database Name: \"{source.database_name}\"",
                f"Available Tables ({len(allowed_tables)}): {', '.join(allowed_tables)}",
                "",
                "Table Definitions & Columns:",
            ]

            for tbl, cols in tables_map.items():
                schema_lines.append(f"Table \"{tbl}\":")
                for c in cols:
                    cname = c.get("column_name", "")
                    dtype = c.get("data_type", "unknown")
                    schema_lines.append(f"  - \"{cname}\" ({dtype})")
                schema_lines.append("")

            schema_context = "\n".join(schema_lines)

            return {
                **state,
                "dialect": dialect,
                "table_name": allowed_tables[0] if allowed_tables else None,
                "allowed_tables": allowed_tables,
                "relevant_columns": [c.get("column_name") for c in columns_meta],
                "schema_context": schema_context,
            }

    # ==========================================
    # Branch B: File Dataset (DuckDB Spreadsheet/CSV)
    # ==========================================
    table_name = f"dataset_{dataset_id.replace('-', '_')}"
    await ensure_dataset_in_duckdb(dataset_id, table_name)

    async with AsyncSessionLocal() as db:
        # Verify dataset exists
        res = await db.execute(select(Dataset).where(Dataset.id == dataset_id))
        dataset = res.scalar_one_or_none()
        if not dataset:
            return {**state, "error": f"Dataset with ID '{dataset_id}' not found."}


        # Load semantic layer
        sem_service = SemanticLayerService(db)
        layer = await sem_service.get(dataset_id)

        # Load data profile (for sample values & types)
        prof_res = await db.execute(
            select(DatasetProfile).where(DatasetProfile.dataset_id == dataset_id)
        )
        prof_row = prof_res.scalar_one_or_none()
        profile: DataProfile | None = None
        if prof_row:
            try:
                profile = DataProfile.model_validate_json(prof_row.profile_json)
            except Exception as e:
                logger.warning("Could not parse profile for %s: %s", dataset_id, e)

        # Fallback if semantic layer doesn't exist yet
        if not layer and profile:
            layer = await sem_service.generate_and_save(profile)

        if not layer or not layer.columns:
            return {
                **state,
                "error": "Dataset semantic layer is not ready. Ingestion may still be processing.",
            }

        # Use SchemaRetrievalService to rank columns if dataset has > 10 columns
        total_cols = len(layer.columns)
        if total_cols > 12:
            try:
                retrieval = SchemaRetrievalService(db)
                relevant_col_names = await retrieval.search(dataset_id, effective_question, top_k=10)
            except Exception as e:
                logger.warning("Vector search fallback to all columns: %s", e)
                relevant_col_names = [c.name for c in layer.columns]
        else:
            relevant_col_names = [c.name for c in layer.columns]

    # Map profile column metadata for sample values
    profile_col_map = {c.name: c for c in profile.columns} if profile else {}

    # Build schema description
    schema_lines = [f"Table Name: \"{table_name}\"", "Columns:"]

    relevant_set = set(relevant_col_names)
    # Always include relevant columns, plus any metrics or dates if small
    for col in layer.columns:
        if col.name in relevant_set or col.column_type in ("metric", "date"):
            prof_col = profile_col_map.get(col.name)
            dtype_str = prof_col.dtype if prof_col else "unknown"
            aliases_str = f", Aliases: {', '.join(col.aliases)}" if col.aliases else ""
            desc_str = f" - {col.description}" if col.description else ""
            agg_str = f", Default Aggregation: {col.aggregation}" if col.aggregation and col.aggregation != "none" else ""

            # Include top distinct values for categorical dimensions to prevent hallucinations
            sample_val_str = ""
            if prof_col and prof_col.top_values and len(prof_col.top_values) > 0 and prof_col.unique_count <= 25:
                samples = [repr(v) for v in prof_col.top_values[:8]]
                sample_val_str = f", Distinct Sample Values: [{', '.join(samples)}]"

            line = f"  - \"{col.name}\" ({dtype_str}, role: {col.column_type}{agg_str}){desc_str}{aliases_str}{sample_val_str}"
            schema_lines.append(line)

    schema_context = "\n".join(schema_lines)

    return {
        **state,
        "table_name": table_name,
        "relevant_columns": relevant_col_names,
        "schema_context": schema_context,
    }
