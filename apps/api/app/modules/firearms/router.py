from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.modules.firearms.schemas import FirearmDetail, FirearmSummary
from app.modules.firearms.service import FirearmService

router = APIRouter()


@router.get("/", response_model=list[FirearmSummary], summary="List and search published firearms")
def list_firearms(
    q: str | None = Query(default=None, min_length=1, max_length=120),
    category: str | None = Query(default=None, max_length=120),
    country: str | None = Query(default=None, min_length=2, max_length=3),
    manufacturer: str | None = Query(default=None, max_length=220),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=24, ge=1, le=100),
    db: Session = Depends(get_db),
) -> list[FirearmSummary]:
    """Return published records only; use q and filters to narrow the archive."""
    items = FirearmService(db).list_firearms(
        query=q,
        category_slug=category,
        country_code=country,
        manufacturer_slug=manufacturer,
        offset=offset,
        limit=limit,
    )
    return [FirearmSummary.model_validate(item) for item in items]


@router.get("/{slug}", response_model=FirearmDetail, summary="Get a published firearm profile")
def get_firearm(slug: str, db: Session = Depends(get_db)) -> FirearmDetail:
    item = FirearmService(db).get_firearm(slug)
    if item is None:
        raise HTTPException(status_code=404, detail="Published firearm record not found")
    return FirearmDetail.model_validate(item)
