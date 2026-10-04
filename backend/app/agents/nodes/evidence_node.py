import logging
from datetime import datetime, timezone
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.dataset import Dataset
from app.services.semantic_layer_service import SemanticLayerService
from app.schemas.evidence import Evidence, MetricDefinition
from app.core.socket_manager import emit_progress

logger = logging.getLogger(__name__)


async def evidence_node(state: dict) -> dict:
    """
    Node 5 (Audit Trail & Provenance Evidence):
    Constructs the verifiable audit trail recording exact source metadata,
    SQL logic, metric formulas, and confidence ratings.
    """
    job_id = state.get("job_id")
    await emit_progress(job_id, "evidence", "Verifying audit trail & provenance...")

    dataset_id = state.get("dataset_id") or ""
    sql = state.get("generated_sql") or ""
    error = state.get("error")
    result_rows = state.get("result_rows") or []
    rows_returned = len(result_rows)
    sql_valid = state.get("sql_valid") or False

    dataset: Dataset | None = None
    metric_defs: list[MetricDefinition] = []

    if dataset_id:
        async with AsyncSessionLocal() as db:
            res = await db.execute(select(Dataset).where(Dataset.id == dataset_id))
            dataset = res.scalar_one_or_none()

            # Load semantic layer for metric formulas
            sem_service = SemanticLayerService(db)
            layer = await sem_service.get(dataset_id)
            if layer and layer.columns:
                sql_upper = sql.upper()
                for col in layer.columns:
                    # If column is a metric and referenced in SQL
                    if col.column_type == "metric" and (col.name in sql or col.label in sql):
                        agg = col.aggregation.upper() if col.aggregation and col.aggregation != "none" else "SUM"
                        formula = f"{agg}(\"{col.name}\")"
                        metric_defs.append(
                            MetricDefinition(
                                label=col.label or col.name,
                                formula=formula,
                                column=col.name,
                            )
                        )

    # If supervisor returned a clarification question, present it cleanly without error
    if error and error.startswith("CLARIFICATION:"):
        clarification_msg = error.replace("CLARIFICATION:", "").strip()
        if not state.get("analysis_summary"):
            state["analysis_summary"] = clarification_msg
        error = None

    # Calculate Confidence & Warnings
    warnings: list[str] = []
    confidence = "verified"

    # If general conversation or clarification with no SQL execution
    if not sql and not error:
        evidence = None
    elif error or not sql_valid:
        confidence = "unverified"
        if error:
            warnings.append(error)
        else:
            warnings.append("SQL query could not be verified.")
    elif rows_returned == 0:
        confidence = "warning"
        warnings.append("The query executed successfully but returned 0 matching records.")

    if dataset and dataset.created_at:
        try:
            created_dt = dataset.created_at
            if created_dt.tzinfo is None:
                created_dt = created_dt.replace(tzinfo=timezone.utc)
            now_dt = datetime.now(timezone.utc)
            age_days = (now_dt - created_dt).total_seconds() / 86400
            if age_days > 30:
                if confidence == "verified":
                    confidence = "warning"
                warnings.append(f"Source data was uploaded {int(age_days)} days ago — results may reflect historical state.")
        except Exception:
            pass

    table_name = f"dataset_{dataset_id.replace('-', '_')}" if dataset_id else ""
    source_name = dataset.original_filename if dataset else (dataset.name if dataset else "Unknown Source")
    source_type = f"{dataset.file_type}_file" if dataset and dataset.file_type else "tabular_dataset"
    rows_scanned = dataset.row_count if dataset and dataset.row_count else rows_returned

    evidence: Evidence | None = None
    if sql:
        evidence = Evidence(
            source_name=source_name,
            source_type=source_type,
            dataset_id=dataset_id,
            table_name=table_name,
            sql_query=sql,
            metric_definitions=metric_defs,
            rows_scanned=rows_scanned,
            rows_returned=rows_returned,
            data_uploaded_at=dataset.created_at if dataset else None,
            confidence=confidence,
            warnings=warnings,
        )

    # Emit done event for real-time subscribers
    job_id = state.get("job_id")
    if job_id:
        chart_spec = state.get("chart_spec")
        chart_spec_dict = None
        if chart_spec:
            chart_spec_dict = (
                chart_spec.model_dump(mode="json")
                if hasattr(chart_spec, "model_dump")
                else (chart_spec.dict() if hasattr(chart_spec, "dict") else chart_spec)
            )

        evidence_dict = None
        if evidence:
            evidence_dict = (
                evidence.model_dump(mode="json")
                if hasattr(evidence, "model_dump")
                else (evidence.dict() if hasattr(evidence, "dict") else evidence)
            )

        plan_dict = state.get("plan")

        await emit_progress(
            job_id=job_id,
            stage="done",
            message="Analysis ready!",
            data={
                "sql": sql,
                "rows": result_rows,
                "columns": state.get("column_names") or [],
                "row_count": rows_returned,
                "plan": plan_dict,
                "chart_spec": chart_spec_dict,
                "evidence": evidence_dict,
                "analysis_summary": state.get("analysis_summary"),
                "error": error,
                # Multi-turn context for frontend badge rendering (Step 4)
                "resolved_question": state.get("resolved_question"),
                "is_followup": state.get("is_followup") or False,
            },
        )

    return {
        **state,
        "evidence": evidence,
        "error": error,
    }
