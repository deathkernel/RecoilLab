from fastapi import APIRouter

from app.modules.catalog import router as catalog_router
from app.modules.firearms.router import router as firearms_router

api_router = APIRouter()
api_router.include_router(firearms_router, prefix="/firearms", tags=["firearms"])
api_router.include_router(catalog_router, prefix="/catalog", tags=["catalog"])
