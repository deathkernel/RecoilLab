from fastapi import APIRouter

from app.modules.admin.router import router as admin_router
from app.modules.catalog import router as catalog_router
from app.modules.external_sources.router import router as external_sources_router
from app.modules.firearms.router import router as firearms_router
from app.modules.timeline import router as timeline_router

api_router = APIRouter()
api_router.include_router(firearms_router, prefix="/firearms", tags=["firearms"])
api_router.include_router(catalog_router, prefix="/catalog", tags=["catalog"])
api_router.include_router(timeline_router, prefix="/timeline", tags=["timeline"])
api_router.include_router(admin_router, prefix="/admin", tags=["admin"])
api_router.include_router(
    external_sources_router,
    prefix="/admin/external-sources",
    tags=["external-sources"],
)
