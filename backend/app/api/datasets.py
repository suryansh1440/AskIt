import logging
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.api.auth import get_current_user_dep
from app.services.dataset_service import DatasetService
from app.services.storage_service import storage_service
from app.services.semantic_layer_service import SemanticLayerService
from app.engines.duckdb_engine import DuckDBEngine
from app.models.dataset_profile import DatasetProfile
from app.models.semantic_layer import DatasetSemanticLayer
from app.schemas.dataset import DatasetResponse, DatasetDetailResponse
from app.schemas.profile import DataProfile
from app.schemas.semantic import SemanticLayer, UpdateSemanticLayerRequest
from app.schemas.auth import ErrorResponse, MessageResponse

logger = logging.getLogger("askit.datasets")
router = APIRouter(prefix="/datasets", tags=["Datasets"])

# 100 MB max upload limit
MAX_FILE_SIZE = 100 * 1024 * 1024


@router.post(
    "/upload",
    response_model=DatasetResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a new dataset (Excel / CSV)",
    description=(
        "Accepts an Excel (.xlsx, .xls) or CSV (.csv) file up to 100MB. "
        "Stores the raw file securely in MinIO/S3 and creates a dataset record in PostgreSQL."
    ),
    responses={
        201: {"model": DatasetResponse, "description": "Dataset successfully uploaded and registered"},
        400: {"model": ErrorResponse, "description": "Unsupported file type or invalid payload"},
        413: {"model": ErrorResponse, "description": "File exceeds maximum allowable size (100MB)"},
        401: {"model": ErrorResponse, "description": "Authentication required"},
    },
)
async def upload_dataset(
    file: UploadFile = File(..., description="Spreadsheet (.xlsx, .xls) or CSV (.csv) file"),
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Handle multipart file upload, storage, and persistence."""
    # 1. Read file bytes
    file_bytes = await file.read()

    # 2. Check file size
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum size of 100MB (received {len(file_bytes)} bytes).",
        )

    if len(file_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    try:
        service = DatasetService(db)
        dataset = await service.upload_file(
            user_id=user.id,
            filename=file.filename or "uploaded_dataset",
            content_type=file.content_type or "",
            file_bytes=file_bytes,
        )
        logger.info(f"Dataset uploaded: '{dataset.name}' ({dataset.file_type}, {len(file_bytes)}B) by {user.email}")
        return dataset
    except ValueError as e:
        logger.error(f"Upload failed: {e}")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get(
    "",
    response_model=list[DatasetResponse],
    status_code=status.HTTP_200_OK,
    summary="List all datasets for current user",
    description="Returns all datasets uploaded by the currently authenticated user ordered by creation time.",
    responses={
        200: {"description": "List of user datasets"},
        401: {"model": ErrorResponse, "description": "Authentication required"},
    },
)
async def list_datasets(
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve all datasets owned by the caller."""
    service = DatasetService(db)
    return await service.list_datasets(user.id)


@router.get(
    "/{dataset_id}",
    response_model=DatasetDetailResponse,
    status_code=status.HTTP_200_OK,
    summary="Get dataset details",
    description="Fetches metadata and generates a presigned download URL for the specified dataset.",
    responses={
        200: {"model": DatasetDetailResponse, "description": "Dataset details with access URL"},
        404: {"model": ErrorResponse, "description": "Dataset not found or access denied"},
        401: {"model": ErrorResponse, "description": "Authentication required"},
    },
)
async def get_dataset(
    dataset_id: str,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve metadata and presigned URL for a single dataset."""
    try:
        service = DatasetService(db)
        dataset = await service.get_dataset(dataset_id, user.id)
        download_url = storage_service.get_url(dataset.file_key)

        return DatasetDetailResponse(
            id=dataset.id,
            name=dataset.name,
            original_filename=dataset.original_filename,
            file_type=dataset.file_type,
            size_bytes=dataset.size_bytes,
            status=dataset.status.value if hasattr(dataset.status, "value") else str(dataset.status),
            row_count=dataset.row_count,
            column_count=dataset.column_count,
            created_at=dataset.created_at,
            file_key=dataset.file_key,
            download_url=download_url,
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get(
    "/{dataset_id}/profile",
    response_model=DataProfile,
    status_code=status.HTTP_200_OK,
    summary="Get data quality profile and statistics",
    description="Returns detailed column statistics, data types, null percentages, unique counts, and data health warnings.",
    responses={
        200: {"model": DataProfile, "description": "Dataset statistical profile"},
        404: {"model": ErrorResponse, "description": "Dataset or profile not found"},
        401: {"model": ErrorResponse, "description": "Authentication required"},
    },
)
async def get_dataset_profile(
    dataset_id: str,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Return the automated statistical data profile for a dataset."""
    service = DatasetService(db)
    try:
        dataset = await service.get_dataset(dataset_id, user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

    result = await db.execute(
        select(DatasetProfile).where(DatasetProfile.dataset_id == dataset_id)
    )
    profile_record = result.scalar_one_or_none()

    if not profile_record:
        # If dataset is already ready, generate and save profile on-demand
        dataset_status = dataset.status.value if hasattr(dataset.status, "value") else str(dataset.status)
        if dataset_status.lower() == "ready":
            try:
                from app.analysis.profiler import DataProfiler
                from app.connectors import get_connector

                raw_bytes = await storage_service.download(dataset.file_key)
                connector = get_connector(dataset.file_type)
                df = connector.read(raw_bytes)
                profiler = DataProfiler()
                data_profile = profiler.profile(dataset.id, df)

                db_profile = DatasetProfile(
                    dataset_id=dataset.id,
                    profile_json=data_profile.model_dump_json(),
                )
                db.add(db_profile)
                await db.commit()
                return data_profile
            except Exception as err:
                logger.error(f"Failed to generate on-demand profile for {dataset_id}: {err}")

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Data profile is not available yet. Please wait for ingestion to complete.",
        )

    return DataProfile.model_validate_json(profile_record.profile_json)


@router.get(
    "/{dataset_id}/semantic-layer",
    response_model=SemanticLayer,
    status_code=status.HTTP_200_OK,
    summary="Get semantic layer business definitions",
    description="Returns the auto-generated or user-verified business definitions, roles, and default aggregations for each column.",
    responses={
        200: {"model": SemanticLayer, "description": "Dataset semantic layer"},
        404: {"model": ErrorResponse, "description": "Dataset or semantic layer not found"},
        401: {"model": ErrorResponse, "description": "Authentication required"},
    },
)
async def get_semantic_layer(
    dataset_id: str,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve or auto-generate the semantic layer for a dataset."""
    service = DatasetService(db)
    try:
        dataset = await service.get_dataset(dataset_id, user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

    semantic_service = SemanticLayerService(db)
    layer = await semantic_service.get(dataset_id)

    if not layer:
        # On-demand generation fallback for ready datasets
        dataset_status = dataset.status.value if hasattr(dataset.status, "value") else str(dataset.status)
        if dataset_status.lower() == "ready":
            try:
                # 1. Fetch or generate profile
                profile_res = await db.execute(
                    select(DatasetProfile).where(DatasetProfile.dataset_id == dataset_id)
                )
                profile_row = profile_res.scalar_one_or_none()

                if profile_row:
                    profile = DataProfile.model_validate_json(profile_row.profile_json)
                else:
                    from app.analysis.profiler import DataProfiler
                    from app.connectors import get_connector

                    raw_bytes = await storage_service.download(dataset.file_key)
                    connector = get_connector(dataset.file_type)
                    df = connector.read(raw_bytes)
                    profiler = DataProfiler()
                    profile = profiler.profile(dataset.id, df)

                    db_profile = DatasetProfile(
                        dataset_id=dataset.id,
                        profile_json=profile.model_dump_json(),
                    )
                    db.add(db_profile)
                    await db.commit()

                # 2. Generate and persist semantic layer
                layer = await semantic_service.generate_and_save(profile)
                return layer
            except Exception as err:
                logger.error(f"Failed to generate semantic layer on-demand for {dataset_id}: {err}")

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Semantic layer is not available yet. Please wait for ingestion to complete.",
        )

    return layer


@router.post(
    "/{dataset_id}/semantic-layer/ai-enrich",
    response_model=SemanticLayer,
    status_code=status.HTTP_200_OK,
    summary="Auto-enrich semantic layer using OpenAI Copilot",
    description="Sends sample table rows and schema to OpenAI to intelligently deduce business labels, descriptions, roles, aliases, and sample questions.",
    responses={
        200: {"model": SemanticLayer, "description": "AI enriched semantic layer"},
        400: {"model": ErrorResponse, "description": "AI configuration or generation error"},
        404: {"model": ErrorResponse, "description": "Dataset not found"},
        401: {"model": ErrorResponse, "description": "Authentication required"},
    },
)
async def ai_enrich_semantic_layer(
    dataset_id: str,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Enrich the dataset's semantic definitions using OpenAI."""
    service = DatasetService(db)
    try:
        dataset = await service.get_dataset(dataset_id, user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

    dataset_status = dataset.status.value if hasattr(dataset.status, "value") else str(dataset.status)
    if dataset_status.lower() != "ready":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Dataset is not ready for AI analysis yet.",
        )

    try:
        from app.services.semantic_ai_service import SemanticAIService

        ai_service = SemanticAIService(db)
        enriched_layer = await ai_service.enrich_dataset(dataset)
        logger.info(f"AI enrichment completed for dataset {dataset_id} by {user.email}")
        return enriched_layer
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as e:
        logger.error(f"OpenAI enrichment failed for {dataset_id}: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI enrichment failed: {str(e)}",
        )


@router.put(
    "/{dataset_id}/semantic-layer",
    response_model=SemanticLayer,
    status_code=status.HTTP_200_OK,
    summary="Update and verify semantic definitions",
    description="Save user customizations to column labels, semantic roles (metric/dimension/date/identifier), aliases, and default aggregations.",
    responses={
        200: {"model": SemanticLayer, "description": "Updated semantic layer"},
        404: {"model": ErrorResponse, "description": "Dataset not found"},
        401: {"model": ErrorResponse, "description": "Authentication required"},
    },
)
async def update_semantic_layer(
    dataset_id: str,
    body: UpdateSemanticLayerRequest,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Save user edits and confirmations for the dataset's semantic definitions."""
    service = DatasetService(db)
    try:
        await service.get_dataset(dataset_id, user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

    semantic_service = SemanticLayerService(db)
    updated_layer = await semantic_service.update(
        dataset_id=dataset_id,
        columns=body.columns,
        sample_questions=body.sample_questions,
    )
    logger.info(f"Semantic layer verified and updated for dataset {dataset_id} by {user.email}")
    return updated_layer


@router.delete(
    "/{dataset_id}",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Delete dataset",
    description="Deletes dataset record from PostgreSQL and removes its object from storage.",
    responses={
        200: {"model": MessageResponse, "description": "Dataset deleted successfully"},
        404: {"model": ErrorResponse, "description": "Dataset not found"},
        401: {"model": ErrorResponse, "description": "Authentication required"},
    },
)
async def delete_dataset(
    dataset_id: str,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Remove dataset and file from storage."""
    try:
        service = DatasetService(db)
        await service.delete_dataset(dataset_id, user.id)
        logger.info(f"Dataset deleted: {dataset_id} by {user.email}")
        return MessageResponse(message="Dataset deleted successfully")
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get(
    "/{dataset_id}/preview",
    status_code=status.HTTP_200_OK,
    summary="Get dataset preview rows",
    description="Returns tabular preview rows using DuckDB engine.",
)
async def get_dataset_preview(
    dataset_id: str,
    limit: int = Query(50, ge=1, le=500),
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """Return tabular preview rows for Data Explorer."""
    service = DatasetService(db)
    try:
        dataset = await service.get_dataset(dataset_id, user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))

    table_name = f"dataset_{dataset.id.replace('-', '_')}"
    engine = DuckDBEngine()
    try:
        df = engine.query(f'SELECT * FROM "{table_name}" LIMIT {limit}')
        columns = list(df.columns)
        rows = df.to_dict(orient="records")
        return {
            "columns": columns,
            "rows": rows,
            "total_rows": dataset.row_count or len(rows),
        }
    except Exception as e:
        logger.warning(f"Preview query failed for {dataset_id}: {e}")
        return {
            "columns": [],
            "rows": [],
            "total_rows": dataset.row_count or 0,
            "error": str(e),
        }



