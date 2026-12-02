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
    warnings: list[str] = Field(default_factory=list)
    can_import: bool


class EnrichmentFieldChange(BaseModel):
    field: str
    existing_value: Any = None
    incoming_value: Any = None
    action: str


class EnrichmentRowResult(BaseModel):
    row: int
    name: str
    slug: str
    status: str
    changes: list[EnrichmentFieldChange] = Field(default_factory=list)
    messages: list[str] = Field(default_factory=list)


class EnrichmentPreviewResponse(BaseModel):
    dataset_id: str
    total: int
    matched: int
    enrichable: int
    unchanged: int
    not_found: int
    fields_to_add: int
    conflicts: int
    rows: list[EnrichmentRowResult]
    can_enrich: bool


class EnrichmentCommitResult(BaseModel):
    dataset_id: str
    updated_count: int
    unchanged_count: int
    fields_added: int
    conflicts_preserved: int
    staged_for_review: int
    sources_linked: int
    records: list[dict[str, Any]]
    publication_status: str = "unchanged"



class CleanupBatchRead(BaseModel):
    dataset_id: str
    record_count: int
    draft_count: int
    non_draft_count: int


class CleanupRecordRead(BaseModel):
    id: int
    name: str
    slug: str
    publication_status: str


class CleanupPreviewRequest(BaseModel):
    dataset_id: str = Field(min_length=1, max_length=120)


class CleanupPreviewResponse(BaseModel):
    dataset_id: str
    total: int
    deletable: int
    blocked: int
    records: list[CleanupRecordRead]
    warnings: list[str] = Field(default_factory=list)
