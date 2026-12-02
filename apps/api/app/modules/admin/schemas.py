from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, model_validator

from app.modules.firearms.schemas import FirearmDetail, SourceRead


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=1, max_length=256)


class AdminUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    full_name: str
    role: str


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: AdminUserRead


class FirearmAdminCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    slug: str = Field(min_length=2, max_length=220, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    category_id: int | None = Field(default=None, ge=1)
    manufacturer_id: int | None = Field(default=None, ge=1)
    country_id: int | None = Field(default=None, ge=1)
    designer_ids: list[int] = Field(default_factory=list, max_length=100)
    cartridge_ids: list[int] = Field(default_factory=list, max_length=100)
    introduction_year: int | None = Field(default=None, ge=1000, le=2200)
    production_start_year: int | None = Field(default=None, ge=1000, le=2200)
    production_end_year: int | None = Field(default=None, ge=1000, le=2200)
    operating_mechanism: str | None = Field(default=None, max_length=120)
    action_type: str | None = Field(default=None, max_length=120)
    summary: str | None = Field(default=None, max_length=4000)
    technical_overview: str | None = Field(default=None, max_length=12000)
    historical_background: str | None = Field(default=None, max_length=20000)
    development_history: str | None = Field(default=None, max_length=20000)
    service_history: str | None = Field(default=None, max_length=20000)
    production_history: str | None = Field(default=None, max_length=20000)
    technical_data: list[dict[str, Any]] = Field(default_factory=list, max_length=100)
    technical_features: list[dict[str, Any]] = Field(default_factory=list, max_length=100)
    dimensions: list[dict[str, Any]] = Field(default_factory=list, max_length=100)
    dimension_diagram_url: str | None = Field(default=None, max_length=1000)
    dimension_diagram_alt: str | None = Field(default=None, max_length=500)


class FirearmAdminUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    slug: str | None = Field(default=None, min_length=2, max_length=220, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    category_id: int | None = Field(default=None, ge=1)
    manufacturer_id: int | None = Field(default=None, ge=1)
    country_id: int | None = Field(default=None, ge=1)
    designer_ids: list[int] | None = Field(default=None, max_length=100)
    cartridge_ids: list[int] | None = Field(default=None, max_length=100)
    introduction_year: int | None = Field(default=None, ge=1000, le=2200)
    production_start_year: int | None = Field(default=None, ge=1000, le=2200)
    production_end_year: int | None = Field(default=None, ge=1000, le=2200)
    operating_mechanism: str | None = Field(default=None, max_length=120)
    action_type: str | None = Field(default=None, max_length=120)
    summary: str | None = Field(default=None, max_length=4000)
    technical_overview: str | None = Field(default=None, max_length=12000)
    historical_background: str | None = Field(default=None, max_length=20000)
    development_history: str | None = Field(default=None, max_length=20000)
    service_history: str | None = Field(default=None, max_length=20000)
    production_history: str | None = Field(default=None, max_length=20000)
    technical_data: list[dict[str, Any]] | None = Field(default=None, max_length=100)
    technical_features: list[dict[str, Any]] | None = Field(default=None, max_length=100)
    dimensions: list[dict[str, Any]] | None = Field(default=None, max_length=100)
    dimension_diagram_url: str | None = Field(default=None, max_length=1000)
    dimension_diagram_alt: str | None = Field(default=None, max_length=500)


class MediaAssetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    asset_url: str
    creator: str | None = None
    rights_holder: str | None = None
    license_name: str | None = None
    source_url: str | None = None
    attribution: str | None = None
    review_status: str


class RevisionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    action: str
    from_status: str | None = None
    to_status: str | None = None
    changes: dict | None = None
    created_at: datetime
    actor_user_id: int | None = None


class FirearmAdminListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    publication_status: str
    updated_at: datetime


class FirearmAdminDetail(FirearmDetail):
    category_id: int | None = None
    manufacturer_id: int | None = None
    country_id: int | None = None
    designer_ids: list[int] = Field(default_factory=list)
    cartridge_ids: list[int] = Field(default_factory=list)
    publication_status: str
    media_assets: list[MediaAssetRead] = Field(default_factory=list)
    revisions: list[RevisionRead] = Field(default_factory=list)


class FirearmAdminRead(FirearmAdminCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    publication_status: str
    created_at: datetime | None = None
    updated_at: datetime | None = None


class SourceCreate(BaseModel):
    source_type: Literal["book", "museum", "archive", "government", "manufacturer", "journal", "website", "other"]
    title: str = Field(min_length=3, max_length=500)
    author: str | None = Field(default=None, max_length=240)
    publisher: str | None = Field(default=None, max_length=240)
    published_year: int | None = Field(default=None, ge=1000, le=2200)
    url: HttpUrl | None = None
    isbn_or_identifier: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=4000)

    @model_validator(mode="after")
    def require_reference_locator(self):
        if self.url is None and not self.isbn_or_identifier:
            raise ValueError("A source must include a URL or a stable identifier")
        return self


class SourceAssertionCreate(BaseModel):
    source_id: int = Field(ge=1)
    claim_text: str = Field(min_length=10, max_length=5000)
    claim_type: Literal["historical", "attribution", "date", "production", "service", "specification", "other"] = "historical"
    page_reference: str | None = Field(default=None, max_length=120)
    section_reference: str | None = Field(default=None, max_length=240)


class SourceAssertionReview(BaseModel):
    verification_status: Literal["verified", "disputed", "rejected", "unverified"]
    confidence: Literal["high", "medium", "low", "unassessed"]
    page_reference: str | None = Field(default=None, max_length=120)
    section_reference: str | None = Field(default=None, max_length=240)
    reviewer_notes: str | None = Field(default=None, max_length=4000)


class MediaAssetCreate(BaseModel):
    title: str = Field(min_length=3, max_length=240)
    asset_url: HttpUrl
    alt_text: str | None = Field(default=None, max_length=500)
    creator: str | None = Field(default=None, max_length=240)
    rights_holder: str | None = Field(default=None, max_length=240)
    license_name: str | None = Field(default=None, max_length=160)
    source_url: HttpUrl | None = None
    attribution: str | None = Field(default=None, max_length=2000)
    usage_notes: str | None = Field(default=None, max_length=2000)


class MediaAssetReview(BaseModel):
    review_status: Literal["approved", "rejected", "pending"]
    usage_notes: str | None = Field(default=None, max_length=2000)


class ManufacturerAdminCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    slug: str = Field(min_length=2, max_length=220, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    country_id: int | None = Field(default=None, ge=1)
    founded_year: int | None = Field(default=None, ge=1000, le=2200)
    dissolved_year: int | None = Field(default=None, ge=1000, le=2200)
    description: str | None = Field(default=None, max_length=12000)
    historical_background: str | None = Field(default=None, max_length=20000)
    website_url: str | None = Field(default=None, max_length=500)


class ManufacturerAdminUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    slug: str | None = Field(default=None, min_length=2, max_length=220, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    country_id: int | None = Field(default=None, ge=1)
    founded_year: int | None = Field(default=None, ge=1000, le=2200)
    dissolved_year: int | None = Field(default=None, ge=1000, le=2200)
    description: str | None = Field(default=None, max_length=12000)
    historical_background: str | None = Field(default=None, max_length=20000)
    website_url: str | None = Field(default=None, max_length=500)


class ManufacturerAdminRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    country_id: int | None = None
    founded_year: int | None = None
    dissolved_year: int | None = None
    description: str | None = None
    historical_background: str | None = None
    website_url: str | None = None


class DesignerAdminCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    slug: str = Field(min_length=2, max_length=220, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    country_id: int | None = Field(default=None, ge=1)
    birth_year: int | None = Field(default=None, ge=1000, le=2200)
    death_year: int | None = Field(default=None, ge=1000, le=2200)
    biography: str | None = Field(default=None, max_length=20000)


class DesignerAdminUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    slug: str | None = Field(default=None, min_length=2, max_length=220, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    country_id: int | None = Field(default=None, ge=1)
    birth_year: int | None = Field(default=None, ge=1000, le=2200)
    death_year: int | None = Field(default=None, ge=1000, le=2200)
    biography: str | None = Field(default=None, max_length=20000)


class DesignerAdminRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    country_id: int | None = None
    birth_year: int | None = None
    death_year: int | None = None
    biography: str | None = None



class CartridgeAdminCreate(BaseModel):
    name: str = Field(min_length=2, max_length=180)
    designation: str | None = Field(default=None, max_length=120)
    introduction_year: int | None = Field(default=None, ge=1000, le=2200)
    historical_notes: str | None = Field(default=None, max_length=12000)
    source_ids: list[int] = Field(default_factory=list, max_length=100)


class CartridgeAdminUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=180)
    designation: str | None = Field(default=None, max_length=120)
    introduction_year: int | None = Field(default=None, ge=1000, le=2200)
    historical_notes: str | None = Field(default=None, max_length=12000)
    source_ids: list[int] | None = Field(default=None, max_length=100)


class CartridgeAdminRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    designation: str | None = None
    introduction_year: int | None = None
    historical_notes: str | None = None
    source_ids: list[int] = Field(default_factory=list)
    sources: list[SourceRead] = Field(default_factory=list)


class VariantAdminCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    slug: str = Field(min_length=2, max_length=220, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    introduction_year: int | None = Field(default=None, ge=1000, le=2200)
    production_start_year: int | None = Field(default=None, ge=1000, le=2200)
    production_end_year: int | None = Field(default=None, ge=1000, le=2200)
    description: str | None = Field(default=None, max_length=12000)
    source_ids: list[int] = Field(default_factory=list, max_length=100)

    @model_validator(mode="after")
    def validate_production_years(self):
        if self.production_start_year and self.production_end_year and self.production_start_year > self.production_end_year:
            raise ValueError("Production start year cannot be after production end year")
        return self


class VariantAdminUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    slug: str | None = Field(default=None, min_length=2, max_length=220, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    introduction_year: int | None = Field(default=None, ge=1000, le=2200)
    production_start_year: int | None = Field(default=None, ge=1000, le=2200)
    production_end_year: int | None = Field(default=None, ge=1000, le=2200)
    description: str | None = Field(default=None, max_length=12000)
    source_ids: list[int] | None = Field(default=None, max_length=100)


class VariantAdminRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    firearm_id: int
    name: str
    slug: str
    introduction_year: int | None = None
    production_start_year: int | None = None
    production_end_year: int | None = None
    description: str | None = None
    source_ids: list[int] = Field(default_factory=list)
    sources: list[SourceRead] = Field(default_factory=list)



class HistoricalEventAdminCreate(BaseModel):
    title: str = Field(min_length=3, max_length=240)
    date_precision: Literal["exact_day", "year_only", "approximate", "disputed"] = "year_only"
    event_date: date | None = None
    year: int | None = Field(default=None, ge=1000, le=2200)
    date_display: str | None = Field(default=None, max_length=120)
    description: str | None = Field(default=None, max_length=12000)
    editorial_notes: str | None = Field(default=None, max_length=8000)
    firearm_ids: list[int] = Field(default_factory=list, max_length=100)
    source_ids: list[int] = Field(default_factory=list, max_length=100)

    @model_validator(mode="after")
    def validate_date_precision(self):
        if self.date_precision == "exact_day" and self.event_date is None:
            raise ValueError("Exact-day events require event_date")
        if self.date_precision == "year_only" and self.year is None:
            raise ValueError("Year-only events require year")
        if self.date_precision in {"approximate", "disputed"} and not self.date_display:
            raise ValueError("Approximate or disputed events require date_display")
        if self.event_date and self.year and self.event_date.year != self.year:
            raise ValueError("event_date and year must refer to the same year")
        if self.event_date and self.year is None:
            self.year = self.event_date.year
        return self


class HistoricalEventAdminUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=240)
    date_precision: Literal["exact_day", "year_only", "approximate", "disputed"] | None = None
    event_date: date | None = None
    year: int | None = Field(default=None, ge=1000, le=2200)
    date_display: str | None = Field(default=None, max_length=120)
    description: str | None = Field(default=None, max_length=12000)
    editorial_notes: str | None = Field(default=None, max_length=8000)
    firearm_ids: list[int] | None = Field(default=None, max_length=100)
    source_ids: list[int] | None = Field(default=None, max_length=100)


class HistoricalEventAdminRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    date_precision: str
    event_date: date | None = None
    year: int | None = None
    date_display: str | None = None
    description: str | None = None
    editorial_notes: str | None = None
    firearm_ids: list[int] = Field(default_factory=list)
    source_ids: list[int] = Field(default_factory=list)
    sources: list[SourceRead] = Field(default_factory=list)
    created_at: datetime | None = None
    updated_at: datetime | None = None
