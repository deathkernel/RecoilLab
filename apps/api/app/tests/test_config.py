import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_production_rejects_development_secret():
    with pytest.raises(ValidationError, match="Production requires a unique SECRET_KEY"):
        Settings(
            app_env="production",
            secret_key="development-only-change-this-secret-key",
        )


def test_production_rejects_short_secret():
    with pytest.raises(ValidationError, match="Production requires a unique SECRET_KEY"):
        Settings(app_env="prod", secret_key="too-short")


def test_production_accepts_unique_secret():
    settings = Settings(
        app_env="production",
        secret_key="a-unique-production-secret-key-with-32-plus-chars",
    )
    assert settings.app_env == "production"


def test_development_keeps_local_default_secret():
    settings = Settings(app_env="development")
    assert settings.secret_key == "development-only-change-this-secret-key"
