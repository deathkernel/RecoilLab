from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ReferenceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str


class CountryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    code: str | None = None


class CategoryRead(ReferenceRead):
    description: str | None = None


class ManufacturerRead(ReferenceRead):
    country: CountryRead | None = None
    founded_year: int | None = None
    dissolved_year: int | None = None


class DesignerRead(ReferenceRead):
    birth_year: int | None = None
    death_year: int | None = None
    biography: str | None = None


class SourceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    source_type: str
    title: str
    author: str | None = None
    publisher: str | None = None
    published_year: int | None = None
    url: str | None = None
    isbn_or_identifier: str | None = None


class CartridgeRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    designation: str | None = None
    introduction_year: int | None = None
    historical_notes: str | None = None
    sources: list[SourceRead] = Field(default_factory=list)


class VariantRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    introduction_year: int | None = None
    production_start_year: int | None = None
    production_end_year: int | None = None
    description: str | None = None
    sources: list[SourceRead] = Field(default_factory=list)


class EventRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    year: int | None = None
    description: str | None = None


class AssertionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    claim_text: str
    claim_type: str
    confidence: str
    verification_status: str
    page_reference: str | None = None
    section_reference: str | None = None
    source: SourceRead


class MediaAssetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    title: str
    asset_url: str
    alt_text: str | None = None
    creator: str | None = None
    rights_holder: str | None = None
    license_name: str | None = None
    source_url: str | None = None
    attribution: str | None = None


class FirearmSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    introduction_year: int | None = None
    operating_mechanism: str | None = None
    action_type: str | None = None
    summary: str | None = None
    category: CategoryRead | None = None
    manufacturer: ManufacturerRead | None = None
    country: CountryRead | None = None


class FirearmDetail(FirearmSummary):
    technical_overview: str | None = None
    historical_background: str | None = None
    development_history: str | None = None
    service_history: str | None = None
    production_history: str | None = None
    technical_data: list[dict[str, Any]] = Field(default_factory=list)
    technical_features: list[dict[str, Any]] = Field(default_factory=list)
    dimensions: list[dict[str, Any]] = Field(default_factory=list)
    dimension_diagram_url: str | None = None
    dimension_diagram_alt: str | None = None
    designers: list[DesignerRead] = Field(default_factory=list)
    cartridges: list[CartridgeRead] = Field(default_factory=list)
    variants: list[VariantRead] = Field(default_factory=list)
    historical_events: list[EventRead] = Field(default_factory=list)
    assertions: list[AssertionRead] = Field(default_factory=list)
    media_assets: list[MediaAssetRead] = Field(default_factory=list)
