from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.entities import AdminUser
from app.modules.admin.dependencies import require_contributor
from app.modules.json_imports.schemas import FirearmJsonFile, ImportPreviewResponse
from app.modules.json_imports.service import commit_import, preview_import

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
