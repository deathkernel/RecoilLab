from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.entities import AdminUser
from app.modules.admin.dependencies import require_contributor
from app.modules.json_imports.schemas import (
    CleanupBatchRead,
    CleanupPreviewRequest,
    CleanupPreviewResponse,
    EnrichmentCommitResult,
    EnrichmentPreviewResponse,
    FirearmJsonFile,
    ImportPreviewResponse,
)
from app.modules.json_imports.service import (
    commit_enrichment,
    commit_import,
    list_cleanup_batches,
    preview_seed_cleanup,
    preview_enrichment,
    preview_import,
)

router = APIRouter(dependencies=[Depends(require_contributor)])


@router.post("/preview", response_model=ImportPreviewResponse)
def preview_json_import(
    payload: FirearmJsonFile,
    db: Annotated[Session, Depends(get_db)],
) -> ImportPreviewResponse:
    return preview_import(db, payload)


@router.post("/commit")
def commit_json_import(
    payload: FirearmJsonFile,
    db: Annotated[Session, Depends(get_db)],
    actor: Annotated[AdminUser, Depends(require_contributor)],
) -> dict:
    return commit_import(db, payload, actor)


@router.post("/enrichment/preview", response_model=EnrichmentPreviewResponse)
def preview_json_enrichment(
    payload: FirearmJsonFile,
    db: Annotated[Session, Depends(get_db)],
) -> EnrichmentPreviewResponse:
    return preview_enrichment(db, payload)


@router.post("/enrichment/commit", response_model=EnrichmentCommitResult)
def commit_json_enrichment(
    payload: FirearmJsonFile,
    db: Annotated[Session, Depends(get_db)],
    actor: Annotated[AdminUser, Depends(require_contributor)],
) -> dict:
    return commit_enrichment(db, payload, actor)



@router.get("/cleanup/batches", response_model=list[CleanupBatchRead])
def get_cleanup_batches(
    db: Annotated[Session, Depends(get_db)],
) -> list[CleanupBatchRead]:
    """List imported JSON batches and their record counts for safe review."""
    return list_cleanup_batches(db)


@router.post("/cleanup/preview", response_model=CleanupPreviewResponse)
def preview_cleanup(
    payload: CleanupPreviewRequest,
    db: Annotated[Session, Depends(get_db)],
) -> CleanupPreviewResponse:
    """Preview exact imported records; this endpoint never deletes data."""
    return preview_seed_cleanup(db, payload.dataset_id)
