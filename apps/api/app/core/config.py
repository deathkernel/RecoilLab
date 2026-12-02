from functools import lru_cache
from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

REPOSITORY_ROOT = Path(__file__).resolve().parents[4]


class Settings(BaseSettings):
    app_name: str = "RecoilLab API"
    app_env: str = "development"
    api_v1_prefix: str = "/api/v1"
    database_url: str = "postgresql+psycopg://recoillab:recoillab@localhost:5432/recoillab"
    cors_origins: str = "http://localhost:3000"
    secret_key: str = "development-only-change-this-secret-key"
    access_token_expire_minutes: int = 480
    gunspec_api_key: str | None = None

    # Resolve the root .env regardless of whether commands run from the repo root
    # or from apps/api (the documented backend working directory).
    model_config = SettingsConfigDict(env_file=REPOSITORY_ROOT / ".env", extra="ignore")

    @model_validator(mode="after")
    def validate_production_secret(self) -> "Settings":
        if self.app_env.strip().lower() in {"prod", "production"}:
            if (
                self.secret_key == "development-only-change-this-secret-key"
                or len(self.secret_key) < 32
            ):
                raise ValueError(
                    "Production requires a unique SECRET_KEY of at least 32 characters."
                )
        return self

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
