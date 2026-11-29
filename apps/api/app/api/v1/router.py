from fastapi import APIRouter

from app.modules.firearms.router import router as firearms_router

api_router = APIRouter()
api_router.include_router(firearms_router, prefix="/firearms", tags=["firearms"])
