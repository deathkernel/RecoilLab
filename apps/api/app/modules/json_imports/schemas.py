from typing import Any

from pydantic import BaseModel, Field, HttpUrl


class ImportSource(BaseModel):
    title: str = Field(min_length=3, max_length=500)
    publisher: str | None = Field(default=None, max_length=240)
    author: str | None = Field(default=None, max_length=240)
    published_year: int | None = Field(default=None, ge=1000, le=2200)
    url: HttpUrl | None = None
    license_note: str | None = Field(default=None, max_length=2000)
    claim_scope: str | None = Field(default=None, max_length=2000)
    verification_status: str | None = Field(default=None, max_length=40)


class ImportFirearm(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    slug: str | None = Field(default=None, max_length=220, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    manufacturer: str | None = Field(default=None, max_length=200)
    country: str | None = Field(default=None, max_length=160)
    category: str | None = Field(default=None, max_length=100)
    introduction_year: int | None = Field(default=None, ge=1000, le=2200)
    cartridges: list[str] = Field(default_factory=list, max_length=30)
    summary: str | None = Field(default=None, max_length=4000)
    historical_background: str | None = Field(default=None, max_length=20000)
    development_history: str | None = Field(default=None, max_length=20000)
    service_history: str | None = Field(default=None, max_length=20000)
    production_history: str | None = Field(default=None, max_length=20000)
    operating_mechanism: str | None = Field(default=None, max_length=120)
    action_type: str | None = Field(default=None, max_length=120)
    technical_data: list[dict[str, Any]] = Field(default_factory=list, max_length=100)
    technical_features: list[dict[str, Any]] = Field(default_factory=list, max_length=100)
    dimensions: list[dict[str, Any]] = Field(default_factory=list, max_length=100)
    sources: list[ImportSource] = Field(default_factory=list, max_length=20)


class FirearmJsonFile(BaseModel):
    schema_version: str = Field(min_length=1, max_length=20)
    dataset_id: str = Field(min_length=1, max_length=120)
    title: str = Field(min_length=1, max_length=240)
    record_count: int | None = Field(default=None, ge=0, le=250)
    firearms: list[ImportFirearm] = Field(min_length=1, max_length=250)


class ImportRowResult(BaseModel):
    row: int
    name: str
    slug: str
    status: str
    messages: list[str] = Field(default_factory=list)


class ImportPreviewResponse(BaseModel):
    dataset_id: str
    total: int
    valid: int
    duplicates: int
    invalid: int
    rows: list[ImportRowResult]
    can_import: bool
