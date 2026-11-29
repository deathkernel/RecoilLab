from pydantic import BaseModel, ConfigDict, Field

class FirearmSummary(BaseModel):
    """Public, high-level identity fields for an encyclopedia entry."""
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    category: str | None = None
    introduction_year: int | None = None

class FirearmCreate(BaseModel):
    """Editorial intake schema; submitted records are not automatically published."""
    name: str = Field(min_length=1, max_length=200)
    slug: str = Field(min_length=1, max_length=220, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    category: str | None = Field(default=None, max_length=100)
    introduction_year: int | None = Field(default=None, ge=1000, le=2200)
