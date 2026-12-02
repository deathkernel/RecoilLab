"""Authenticated API endpoints for external research-source discovery."""
from fastapi import APIRouter, Depends, HTTPException, Query

from app.modules.admin.dependencies import require_contributor
from app.modules.external_sources.service import (
    ProviderError,
    list_providers,
    search_sources,
)

router = APIRouter(dependencies=[Depends(require_contributor)])


@router.get("/providers", summary="List configured external research providers")
def get_external_providers() -> list[dict[str, str]]:
    return list_providers()


@router.get("/search", summary="Search an external research provider")
def search_external_provider(
    provider: str = Query(min_length=2, max_length=40),
    q: str = Query(min_length=2, max_length=160),
    limit: int = Query(default=8, ge=1, le=10),
) -> dict:
    try:
        results = search_sources(provider, q.strip(), limit)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except ProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    return {
        "provider": provider,
        "query": q.strip(),
        "count": len(results),
        "results": results,
        "publication_status": "discovery_only",
        "notice": "Results are not imported or verified. Review source rights and claims before adding them to the catalogue.",
    }
