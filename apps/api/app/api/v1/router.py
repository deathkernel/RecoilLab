from fastapi import APIRouter

from app.modules.admin.router import router as admin_router
from app.modules.catalog import router as catalog_router
from app.modules.json_imports.router import router as json_import_router
from app.modules.firearms.router import router as firearms_router
from app.modules.timeline import router as timeline_router

api_router = APIRouter()
api_router.include_router(firearms_router, prefix="/firearms", tags=["firearms"])
api_router.include_router(catalog_router, prefix="/catalog", tags=["catalog"])
api_router.include_router(timeline_router, prefix="/timeline", tags=["timeline"])
api_router.include_router(admin_router, prefix="/admin", tags=["admin"])
api_router.include_router(
    json_import_router,
    prefix="/admin/json-import",
    tags=["json-import"],
)
