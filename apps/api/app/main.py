from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.database import engine

app = FastAPI(
    title=settings.app_name,
    version="0.2.0",
    description="A source-backed encyclopedia API for historical and modern firearm records.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/health", tags=["system"])
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "recoillab-api"}


@app.get("/health/database", tags=["system"])
def database_health_check() -> dict[str, str]:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        # Do not leak database credentials or connection details to callers.
        raise __import__("fastapi").HTTPException(
            status_code=503, detail="Database connection unavailable"
        ) from exc
    return {"status": "ok", "service": "postgresql"}


app.include_router(api_router, prefix=settings.api_v1_prefix)
