from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.modules.firearms.schemas import FirearmSummary
from app.modules.firearms.service import FirearmService

router = APIRouter()


@router.get("/", response_model=list[FirearmSummary])
def list_firearms(db: Session = Depends(get_db)) -> list[FirearmSummary]:
    """List high-level firearm identity records."""
    return FirearmService(db).list_firearms()
