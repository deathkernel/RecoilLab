from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.models.entities import Category, Country, Manufacturer

router = APIRouter()


class CategoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    description: str | None = None
    parent_id: int | None = None


class CountryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    code: str | None = None
    historical_name: str | None = None


class ManufacturerItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    founded_year: int | None = None
    dissolved_year: int | None = None
    country: CountryItem | None = None


@router.get("/categories", response_model=list[CategoryItem])
def list_categories(db: Session = Depends(get_db)) -> list[CategoryItem]:
    records = db.scalars(select(Category).order_by(Category.name.asc())).all()
    return [CategoryItem.model_validate(item) for item in records]


@router.get("/countries", response_model=list[CountryItem])
def list_countries(db: Session = Depends(get_db)) -> list[CountryItem]:
    records = db.scalars(select(Country).order_by(Country.name.asc())).all()
    return [CountryItem.model_validate(item) for item in records]


@router.get("/manufacturers", response_model=list[ManufacturerItem])
def list_manufacturers(db: Session = Depends(get_db)) -> list[ManufacturerItem]:
    statement = select(Manufacturer).options(joinedload(Manufacturer.country)).order_by(Manufacturer.name.asc())
    records = db.scalars(statement).unique().all()
    return [ManufacturerItem.model_validate(item) for item in records]
