from datetime import date

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy import exists, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.database import get_db
from app.models.entities import Firearm, HistoricalEvent, historical_event_firearms

router = APIRouter()


class TimelineFirearmRead(BaseModel):
    id: int
    name: str
    slug: str


class TimelineEventRead(BaseModel):
    id: int
    title: str
    event_date: date | None = None
    year: int | None = None
    date_precision: str = "year_only"
    date_display: str | None = None
    description: str | None = None
    firearms: list[TimelineFirearmRead] = Field(default_factory=list)


@router.get("/", response_model=list[TimelineEventRead], summary="List historical events linked to published records")
def list_timeline_events(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
) -> list[TimelineEventRead]:
    published_link = exists(
        select(Firearm.id)
        .select_from(historical_event_firearms)
        .join(Firearm, Firearm.id == historical_event_firearms.c.firearm_id)
        .where(
            historical_event_firearms.c.event_id == HistoricalEvent.id,
            Firearm.publication_status == "published",
        )
    )
    events = db.scalars(
        select(HistoricalEvent)
        .where(published_link)
        .options(
            selectinload(HistoricalEvent.firearms).options(
                joinedload(Firearm.category),
                joinedload(Firearm.manufacturer),
                joinedload(Firearm.country),
            )
        )
        .order_by(HistoricalEvent.year.asc().nulls_last(), HistoricalEvent.event_date.asc().nulls_last(), HistoricalEvent.title.asc())
        .offset(offset)
        .limit(limit)
    ).unique().all()

    return [
        TimelineEventRead(
            id=event.id,
            title=event.title,
            event_date=event.event_date,
            year=event.year,
            date_precision=event.date_precision,
            date_display=event.date_display,
            description=event.description,
            firearms=[
                TimelineFirearmRead(id=firearm.id, name=firearm.name, slug=firearm.slug)
                for firearm in event.firearms
                if firearm.publication_status == "published"
            ],
        )
        for event in events
    ]
