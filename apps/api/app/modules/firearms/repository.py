from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.entities import Cartridge, Category, Country, Firearm, FirearmVariant, Manufacturer, MediaAsset, SourceAssertion


class FirearmRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_published(
        self,
        *,
        query: str | None = None,
        category_slug: str | None = None,
        country_code: str | None = None,
        manufacturer_slug: str | None = None,
        offset: int = 0,
        limit: int = 24,
    ) -> list[Firearm]:
        statement = (
            select(Firearm)
            .where(Firearm.publication_status == "published")
            .options(
                joinedload(Firearm.category),
                joinedload(Firearm.country),
                joinedload(Firearm.manufacturer).joinedload(Manufacturer.country),
            )
            .order_by(Firearm.name.asc())
            .offset(offset)
            .limit(limit)
        )
        if query:
            needle = f"%{query.strip()}%"
            statement = statement.where(
                or_(
                    Firearm.name.ilike(needle),
                    Firearm.summary.ilike(needle),
                    Firearm.historical_background.ilike(needle),
                    Firearm.technical_overview.ilike(needle),
                    Firearm.manufacturer.has(Manufacturer.name.ilike(needle)),
                    Firearm.country.has(Country.name.ilike(needle)),
                )
            )
        if category_slug:
            category = self.db.scalar(select(Category).where(Category.slug == category_slug))
            if category is None:
                return []
            category_ids = {category.id}
            frontier = {category.id}
            while frontier:
                child_ids = set(self.db.scalars(
                    select(Category.id).where(Category.parent_id.in_(frontier))
                ).all())
                frontier = child_ids - category_ids
                category_ids.update(frontier)
            statement = statement.where(Firearm.category_id.in_(category_ids))
        if country_code:
            statement = statement.where(Firearm.country.has(code=country_code.upper()))
        if manufacturer_slug:
            statement = statement.where(Firearm.manufacturer.has(slug=manufacturer_slug))
        return list(self.db.scalars(statement).unique().all())

    def get_published_by_slug(self, slug: str) -> Firearm | None:
        statement = (
            select(Firearm)
            .where(Firearm.slug == slug, Firearm.publication_status == "published")
            .options(
                joinedload(Firearm.category),
                joinedload(Firearm.country),
                joinedload(Firearm.manufacturer).joinedload(Manufacturer.country),
                selectinload(Firearm.variants).selectinload(FirearmVariant.sources),
                selectinload(Firearm.historical_events),
                selectinload(Firearm.media_assets.and_(MediaAsset.review_status == "approved")),
                selectinload(Firearm.designers),
                selectinload(Firearm.cartridges).selectinload(Cartridge.sources),
                selectinload(
                    Firearm.assertions.and_(
                        SourceAssertion.verification_status.in_(["verified", "disputed"])
                    )
                ).joinedload(SourceAssertion.source),
            )
        )
        return self.db.scalars(statement).unique().one_or_none()
