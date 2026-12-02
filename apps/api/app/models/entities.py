from __future__ import annotations

from datetime import date, datetime
from typing import Any

from sqlalchemy import (
    JSON, Column, Date, DateTime, ForeignKey, Integer, String, Table, Text,
    UniqueConstraint, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

firearm_designers = Table(
    "firearm_designers", Base.metadata,
    Column("firearm_id", ForeignKey("firearms.id", ondelete="CASCADE"), primary_key=True),
    Column("designer_id", ForeignKey("designers.id", ondelete="CASCADE"), primary_key=True),
)
firearm_cartridges = Table(
    "firearm_cartridges", Base.metadata,
    Column("firearm_id", ForeignKey("firearms.id", ondelete="CASCADE"), primary_key=True),
    Column("cartridge_id", ForeignKey("cartridges.id", ondelete="CASCADE"), primary_key=True),
)
cartridge_sources = Table(
    "cartridge_sources", Base.metadata,
    Column("cartridge_id", ForeignKey("cartridges.id", ondelete="CASCADE"), primary_key=True),
    Column("source_id", ForeignKey("sources.id", ondelete="RESTRICT"), primary_key=True),
)
firearm_variant_sources = Table(
    "firearm_variant_sources", Base.metadata,
    Column("variant_id", ForeignKey("firearm_variants.id", ondelete="CASCADE"), primary_key=True),
    Column("source_id", ForeignKey("sources.id", ondelete="RESTRICT"), primary_key=True),
)
historical_event_sources = Table(
    "historical_event_sources", Base.metadata,
    Column("event_id", ForeignKey("historical_events.id", ondelete="CASCADE"), primary_key=True),
    Column("source_id", ForeignKey("sources.id", ondelete="RESTRICT"), primary_key=True),
)
historical_event_firearms = Table(
    "historical_event_firearms", Base.metadata,
    Column("event_id", ForeignKey("historical_events.id", ondelete="CASCADE"), primary_key=True),
    Column("firearm_id", ForeignKey("firearms.id", ondelete="CASCADE"), primary_key=True),
)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class Country(TimestampMixin, Base):
    __tablename__ = "countries"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(160), unique=True, nullable=False)
    code: Mapped[str | None] = mapped_column(String(3), unique=True)
    historical_name: Mapped[str | None] = mapped_column(String(160))
    notes: Mapped[str | None] = mapped_column(Text)
    firearms: Mapped[list[Firearm]] = relationship(back_populates="country")
    manufacturers: Mapped[list[Manufacturer]] = relationship(back_populates="country")


class Category(TimestampMixin, Base):
    __tablename__ = "categories"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    parent_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id", ondelete="SET NULL"))
    parent: Mapped[Category | None] = relationship(remote_side="Category.id", back_populates="children")
    children: Mapped[list[Category]] = relationship(back_populates="parent")
    firearms: Mapped[list[Firearm]] = relationship(back_populates="category")


class Manufacturer(TimestampMixin, Base):
    __tablename__ = "manufacturers"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(220), unique=True, nullable=False)
    country_id: Mapped[int | None] = mapped_column(ForeignKey("countries.id", ondelete="SET NULL"))
    founded_year: Mapped[int | None] = mapped_column(Integer)
    dissolved_year: Mapped[int | None] = mapped_column(Integer)
    description: Mapped[str | None] = mapped_column(Text)
    historical_background: Mapped[str | None] = mapped_column(Text)
    website_url: Mapped[str | None] = mapped_column(String(500))
    country: Mapped[Country | None] = relationship(back_populates="manufacturers")
    firearms: Mapped[list[Firearm]] = relationship(back_populates="manufacturer")


class Designer(TimestampMixin, Base):
    __tablename__ = "designers"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(220), unique=True, nullable=False)
    country_id: Mapped[int | None] = mapped_column(ForeignKey("countries.id", ondelete="SET NULL"))
    birth_year: Mapped[int | None] = mapped_column(Integer)
    death_year: Mapped[int | None] = mapped_column(Integer)
    biography: Mapped[str | None] = mapped_column(Text)
    firearms: Mapped[list[Firearm]] = relationship(secondary=firearm_designers, back_populates="designers")


class Cartridge(TimestampMixin, Base):
    __tablename__ = "cartridges"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(180), unique=True, nullable=False)
    designation: Mapped[str | None] = mapped_column(String(120))
    introduction_year: Mapped[int | None] = mapped_column(Integer)
    historical_notes: Mapped[str | None] = mapped_column(Text)
    firearms: Mapped[list[Firearm]] = relationship(secondary=firearm_cartridges, back_populates="cartridges")
    sources: Mapped[list[Source]] = relationship(secondary=cartridge_sources)

    @property
    def source_ids(self) -> list[int]:
        return [source.id for source in self.sources]


class Firearm(TimestampMixin, Base):
    __tablename__ = "firearms"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(220), unique=True, nullable=False)
    category_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id", ondelete="SET NULL"))
    manufacturer_id: Mapped[int | None] = mapped_column(ForeignKey("manufacturers.id", ondelete="SET NULL"))
    country_id: Mapped[int | None] = mapped_column(ForeignKey("countries.id", ondelete="SET NULL"))
    introduction_year: Mapped[int | None] = mapped_column(Integer)
    production_start_year: Mapped[int | None] = mapped_column(Integer)
    production_end_year: Mapped[int | None] = mapped_column(Integer)
    operating_mechanism: Mapped[str | None] = mapped_column(String(120))
    action_type: Mapped[str | None] = mapped_column(String(120))
    summary: Mapped[str | None] = mapped_column(Text)
    technical_overview: Mapped[str | None] = mapped_column(Text)
    historical_background: Mapped[str | None] = mapped_column(Text)
    development_history: Mapped[str | None] = mapped_column(Text)
    service_history: Mapped[str | None] = mapped_column(Text)
    production_history: Mapped[str | None] = mapped_column(Text)
    technical_data: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list, server_default="[]")
    technical_features: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list, server_default="[]")
    dimensions: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list, server_default="[]")
    dimension_diagram_url: Mapped[str | None] = mapped_column(String(1000))
    dimension_diagram_alt: Mapped[str | None] = mapped_column(String(500))
    publication_status: Mapped[str] = mapped_column(
        String(24), nullable=False, default="draft", server_default="draft", index=True
    )
    category: Mapped[Category | None] = relationship(back_populates="firearms")
    manufacturer: Mapped[Manufacturer | None] = relationship(back_populates="firearms")
    country: Mapped[Country | None] = relationship(back_populates="firearms")
    designers: Mapped[list[Designer]] = relationship(secondary=firearm_designers, back_populates="firearms")

    @property
    def designer_ids(self) -> list[int]:
        """Expose linked designer identifiers to the admin read schema."""
        return [designer.id for designer in self.designers]

    cartridges: Mapped[list[Cartridge]] = relationship(secondary=firearm_cartridges, back_populates="firearms")

    @property
    def cartridge_ids(self) -> list[int]:
        return [cartridge.id for cartridge in self.cartridges]
    variants: Mapped[list[FirearmVariant]] = relationship(back_populates="firearm", cascade="all, delete-orphan")
    historical_events: Mapped[list[HistoricalEvent]] = relationship(
        secondary=historical_event_firearms, back_populates="firearms"
    )
    assertions: Mapped[list[SourceAssertion]] = relationship(back_populates="firearm", cascade="all, delete-orphan")
    media_assets: Mapped[list[MediaAsset]] = relationship(back_populates="firearm", cascade="all, delete-orphan")
    revisions: Mapped[list[EditorialRevision]] = relationship(back_populates="firearm", cascade="all, delete-orphan")


class FirearmVariant(TimestampMixin, Base):
    __tablename__ = "firearm_variants"
    __table_args__ = (UniqueConstraint("firearm_id", "slug", name="uq_variant_firearm_slug"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    firearm_id: Mapped[int] = mapped_column(ForeignKey("firearms.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    slug: Mapped[str] = mapped_column(String(220), nullable=False)
    introduction_year: Mapped[int | None] = mapped_column(Integer)
    production_start_year: Mapped[int | None] = mapped_column(Integer)
    production_end_year: Mapped[int | None] = mapped_column(Integer)
    description: Mapped[str | None] = mapped_column(Text)
    firearm: Mapped[Firearm] = relationship(back_populates="variants")
    sources: Mapped[list[Source]] = relationship(secondary=firearm_variant_sources)

    @property
    def source_ids(self) -> list[int]:
        return [source.id for source in self.sources]


class HistoricalEvent(TimestampMixin, Base):
    __tablename__ = "historical_events"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(240), nullable=False, index=True)
    event_date: Mapped[date | None] = mapped_column(Date)
    year: Mapped[int | None] = mapped_column(Integer, index=True)
    description: Mapped[str | None] = mapped_column(Text)
    date_precision: Mapped[str] = mapped_column(String(24), nullable=False, default="year_only", server_default="year_only")
    date_display: Mapped[str | None] = mapped_column(String(120))
    editorial_notes: Mapped[str | None] = mapped_column(Text)
    firearms: Mapped[list[Firearm]] = relationship(
        secondary=historical_event_firearms, back_populates="historical_events"
    )
    sources: Mapped[list[Source]] = relationship(secondary=historical_event_sources)

    @property
    def firearm_ids(self) -> list[int]:
        return [firearm.id for firearm in self.firearms]

    @property
    def source_ids(self) -> list[int]:
        return [source.id for source in self.sources]


class Source(TimestampMixin, Base):
    __tablename__ = "sources"
    id: Mapped[int] = mapped_column(primary_key=True)
    source_type: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    author: Mapped[str | None] = mapped_column(String(240))
    publisher: Mapped[str | None] = mapped_column(String(240))
    published_year: Mapped[int | None] = mapped_column(Integer)
    url: Mapped[str | None] = mapped_column(String(1000))
    isbn_or_identifier: Mapped[str | None] = mapped_column(String(120))
    accessed_on: Mapped[date | None] = mapped_column(Date)
    notes: Mapped[str | None] = mapped_column(Text)
    assertions: Mapped[list[SourceAssertion]] = relationship(back_populates="source")


class SourceAssertion(TimestampMixin, Base):
    __tablename__ = "source_assertions"
    id: Mapped[int] = mapped_column(primary_key=True)
    firearm_id: Mapped[int] = mapped_column(ForeignKey("firearms.id", ondelete="CASCADE"))
    source_id: Mapped[int] = mapped_column(ForeignKey("sources.id", ondelete="RESTRICT"))
    claim_text: Mapped[str] = mapped_column(Text, nullable=False)
    claim_type: Mapped[str] = mapped_column(String(60), nullable=False, default="historical", server_default="historical")
    confidence: Mapped[str] = mapped_column(String(24), nullable=False, default="unassessed", server_default="unassessed")
    verification_status: Mapped[str] = mapped_column(String(24), nullable=False, default="unverified", server_default="unverified")
    page_reference: Mapped[str | None] = mapped_column(String(120))
    section_reference: Mapped[str | None] = mapped_column(String(240))
    reviewer_notes: Mapped[str | None] = mapped_column(Text)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    firearm: Mapped[Firearm] = relationship(back_populates="assertions")
    source: Mapped[Source] = relationship(back_populates="assertions")


class MediaAsset(TimestampMixin, Base):
    __tablename__ = "media_assets"
    id: Mapped[int] = mapped_column(primary_key=True)
    firearm_id: Mapped[int | None] = mapped_column(ForeignKey("firearms.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(240), nullable=False)
    asset_url: Mapped[str] = mapped_column(String(1000), nullable=False)
    alt_text: Mapped[str | None] = mapped_column(String(500))
    creator: Mapped[str | None] = mapped_column(String(240))
    rights_holder: Mapped[str | None] = mapped_column(String(240))
    license_name: Mapped[str | None] = mapped_column(String(160))
    source_url: Mapped[str | None] = mapped_column(String(1000))
    attribution: Mapped[str | None] = mapped_column(Text)
    usage_notes: Mapped[str | None] = mapped_column(Text)
    review_status: Mapped[str] = mapped_column(String(24), nullable=False, default="pending", server_default="pending")
    firearm: Mapped[Firearm | None] = relationship(back_populates="media_assets")



class AdminUser(TimestampMixin, Base):
    __tablename__ = "admin_users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(500), nullable=False)
    role: Mapped[str] = mapped_column(String(24), nullable=False, default="admin", server_default="admin")
    is_active: Mapped[bool] = mapped_column(default=True, server_default="true", nullable=False)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    revisions: Mapped[list[EditorialRevision]] = relationship(back_populates="actor")


class EditorialRevision(Base):
    __tablename__ = "editorial_revisions"

    id: Mapped[int] = mapped_column(primary_key=True)
    firearm_id: Mapped[int] = mapped_column(ForeignKey("firearms.id", ondelete="CASCADE"), nullable=False, index=True)
    actor_user_id: Mapped[int | None] = mapped_column(ForeignKey("admin_users.id", ondelete="SET NULL"))
    action: Mapped[str] = mapped_column(String(40), nullable=False)
    from_status: Mapped[str | None] = mapped_column(String(24))
    to_status: Mapped[str | None] = mapped_column(String(24))
    changes: Mapped[dict | None] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    firearm: Mapped[Firearm] = relationship(back_populates="revisions")
    actor: Mapped[AdminUser | None] = relationship(back_populates="revisions")
