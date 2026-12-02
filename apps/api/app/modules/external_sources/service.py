"""Normalize discovery results from public research APIs.

These connectors only discover and preview source material. They never publish
records or treat community-edited data as verified technical specifications.
"""
from __future__ import annotations

import json
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.core.config import settings

USER_AGENT = (
    "RecoilLab-Research-Client/1.0 "
    "(https://github.com/deathkernel/RecoilLab; educational research archive)"
)
TIMEOUT_SECONDS = 18
MAX_RESULTS = 10


class ProviderError(RuntimeError):
    """A public source could not be queried or returned an invalid response."""


def _get_json(url: str) -> dict[str, Any]:
    request = Request(url, headers={"Accept": "application/json", "User-Agent": USER_AGENT})
    try:
        with urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        raise ProviderError(f"Source returned HTTP {exc.code}") from exc
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise ProviderError("Source is temporarily unavailable") from exc
    if not isinstance(payload, dict):
        raise ProviderError("Source returned an unexpected response")
    return payload


def _clean(value: Any, limit: int = 1200) -> str | None:
    if not isinstance(value, str):
        return None
    text = " ".join(value.split()).strip()
    return text[:limit] or None


def search_wikidata(query: str, limit: int) -> list[dict[str, Any]]:
    params = urlencode({
        "action": "wbsearchentities", "search": query, "language": "en",
        "format": "json", "limit": min(limit, MAX_RESULTS), "type": "item",
    })
    payload = _get_json(f"https://www.wikidata.org/w/api.php?{params}")
    results = []
    for item in payload.get("search", []):
        qid = _clean(item.get("id"), 32)
        if not qid or not qid.startswith("Q"):
            continue
        results.append({
            "provider": "wikidata", "record_type": "knowledge_item",
            "external_id": qid, "title": _clean(item.get("label"), 240),
            "description": _clean(item.get("description")),
            "url": f"https://www.wikidata.org/wiki/{qid}",
            "license": "CC0 (Wikidata structured data)",
            "data_quality": "community-maintained; verify claims independently",
        })
    return results


def _commons_meta(metadata: dict[str, Any], key: str) -> str | None:
    entry = metadata.get(key) or {}
    return _clean(entry.get("value"))


def search_commons(query: str, limit: int) -> list[dict[str, Any]]:
    params = urlencode({
        "action": "query", "format": "json", "generator": "search",
        "gsrsearch": f"filetype:bitmap {query}", "gsrnamespace": 6,
        "gsrlimit": min(limit, MAX_RESULTS), "prop": "imageinfo",
        "iiprop": "url|extmetadata",
    })
    payload = _get_json(f"https://commons.wikimedia.org/w/api.php?{params}")
    pages = payload.get("query", {}).get("pages", {})
    results = []
    for page in pages.values() if isinstance(pages, dict) else []:
        info = (page.get("imageinfo") or [{}])[0]
        metadata = info.get("extmetadata") or {}
        page_id = page.get("pageid")
        results.append({
            "provider": "wikimedia_commons", "record_type": "image",
            "external_id": str(page_id) if page_id else None,
            "title": _clean(page.get("title"), 240),
            "description": _commons_meta(metadata, "ImageDescription"),
            "url": _clean(info.get("url"), 2000),
            "source_url": _clean(info.get("descriptionurl"), 2000),
            "creator": _commons_meta(metadata, "Artist"), "license": _commons_meta(metadata, "LicenseShortName"),
            "attribution": _commons_meta(metadata, "Credit") or _commons_meta(metadata, "Attribution"),
            "data_quality": "review image relevance, licence and attribution before use",
        })
    return results


def search_wikipedia(query: str, limit: int) -> list[dict[str, Any]]:
    params = urlencode({
        "action": "query", "format": "json", "list": "search",
        "srsearch": query, "srlimit": min(limit, MAX_RESULTS),
        "srnamespace": 0, "utf8": 1,
    })
    payload = _get_json(f"https://en.wikipedia.org/w/api.php?{params}")
    results = []
    for item in payload.get("query", {}).get("search", []):
        title = _clean(item.get("title"), 240)
        if not title:
            continue
        results.append({
            "provider": "wikipedia", "record_type": "article",
            "external_id": str(item.get("pageid") or ""),
            "title": title,
            "description": _clean(item.get("snippet")),
            "url": "https://en.wikipedia.org/wiki/" + title.replace(" ", "_"),
            "license": "CC BY-SA; check individual page and media terms",
            "data_quality": "secondary source; use for discovery, not sole verification",
        })
    return results


def search_internet_archive(query: str, limit: int) -> list[dict[str, Any]]:
    params = urlencode({
        "q": query, "fl[]": ["identifier", "title", "creator", "year", "description"],
        "rows": min(limit, MAX_RESULTS), "page": 1, "output": "json",
    }, doseq=True)
    payload = _get_json(f"https://archive.org/advancedsearch.php?{params}")
    docs = payload.get("response", {}).get("docs", [])
    results = []
    for item in docs:
        identifier = _clean(item.get("identifier"), 240)
        if not identifier:
            continue
        results.append({
            "provider": "internet_archive", "record_type": "archive_item",
            "external_id": identifier,
            "title": _clean(item.get("title"), 240),
            "description": _clean(item.get("description")),
            "creator": _clean(item.get("creator"), 240),
            "year": item.get("year"),
            "url": f"https://archive.org/details/{identifier}",
            "license": None,
            "data_quality": "rights vary by item; inspect item metadata before reuse",
        })
    return results



def search_github_datasets(query: str, limit: int) -> list[dict[str, Any]]:
    params = urlencode({
        "q": f"{query} firearm dataset in:name,description,readme",
        "sort": "updated", "order": "desc", "per_page": min(limit, MAX_RESULTS),
    })
    request = Request(
        f"https://api.github.com/search/repositories?{params}",
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": USER_AGENT,
            "X-GitHub-Api-Version": "2022-11-28",
        },
    )
    try:
        with urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        raise ProviderError(f"GitHub returned HTTP {exc.code}") from exc
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise ProviderError("GitHub is temporarily unavailable") from exc
    results = []
    for item in payload.get("items", []):
        full_name = _clean(item.get("full_name"), 240)
        if not full_name:
            continue
        license_info = item.get("license") or {}
        results.append({
            "provider": "github_datasets", "record_type": "repository",
            "external_id": str(item.get("id") or ""),
            "title": full_name,
            "description": _clean(item.get("description")),
            "url": _clean(item.get("html_url"), 2000),
            "license": _clean(license_info.get("spdx_id")) or "Not declared",
            "stars": item.get("stargazers_count"),
            "updated_at": item.get("updated_at"),
            "data_quality": "repository discovery only; inspect code, provenance and licence before reuse",
        })
    return results


def search_gunspec(query: str, limit: int) -> list[dict[str, Any]]:
    if not settings.gunspec_api_key:
        raise ProviderError("GunSpec is optional. Add GUNSPEC_API_KEY to the local .env to enable its free Explorer tier.")
    params = urlencode({"per_page": min(limit, MAX_RESULTS), "page": 1})
    request = Request(
        f"https://api.gunspec.io/v1/firearms?{params}",
        headers={
            "Accept": "application/json",
            "User-Agent": USER_AGENT,
            "X-API-Key": settings.gunspec_api_key,
        },
    )
    try:
        with urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except HTTPError as exc:
        raise ProviderError(f"GunSpec returned HTTP {exc.code}; check API key and Explorer quota") from exc
    except (URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise ProviderError("GunSpec is temporarily unavailable") from exc
    rows = payload.get("data", [])
    results = []
    needle = query.casefold()
    for item in rows if isinstance(rows, list) else []:
        name = _clean(item.get("name"), 240)
        if not name or needle not in name.casefold():
            continue
        slug = _clean(item.get("id"), 180)
        results.append({
            "provider": "gunspec", "record_type": "firearm_summary",
            "external_id": slug, "title": name,
            "description": _clean(item.get("manufacturerId"), 240),
            "url": f"https://gunspec.io/en/firearms/{slug}" if slug else None,
            "license": "Provider terms apply; verify reuse rights",
            "data_quality": "free Explorer summary only; not a complete technical dossier",
        })
    return results[:limit]


PROVIDERS = {
    "wikidata": {
        "name": "Wikidata", "kind": "structured_data",
        "license": "CC0", "search": search_wikidata,
        "description": "Discover firearm entities, manufacturers, designers and dates.",
    },
    "wikimedia_commons": {
        "name": "Wikimedia Commons", "kind": "media",
        "license": "Per-file licence", "search": search_commons,
        "description": "Find images with creator and licence metadata for editorial review.",
    },
    "wikipedia": {
        "name": "Wikipedia", "kind": "reference",
        "license": "CC BY-SA", "search": search_wikipedia,
        "description": "Discover historical and manufacturer background articles.",
    },
    "github_datasets": {
        "name": "GitHub open datasets", "kind": "dataset_discovery",
        "license": "Per-repository licence", "search": search_github_datasets,
        "description": "Discover open-source datasets; inspect their provenance and licence before reuse.",
    },
    "gunspec": {
        "name": "GunSpec", "kind": "firearm_catalogue",
        "license": "Provider terms; free Explorer limits", "search": search_gunspec,
        "description": "Optional free-tier firearm summary lookup; requires a local API key.",
    },
    "internet_archive": {
        "name": "Internet Archive", "kind": "archive",
        "license": "Per-item rights", "search": search_internet_archive,
        "description": "Discover historic catalogues, manuals and publications.",
    },
}


def list_providers() -> list[dict[str, str]]:
    return [
        {
            "id": provider_id, "name": config["name"], "kind": config["kind"],
            "license": config["license"], "description": config["description"],
            "status": "needs_api_key" if provider_id == "gunspec" and not settings.gunspec_api_key else "available",
        }
        for provider_id, config in PROVIDERS.items()
    ]


def search_sources(provider_id: str, query: str, limit: int = 8) -> list[dict[str, Any]]:
    provider = PROVIDERS.get(provider_id)
    if provider is None:
        raise ValueError("Unsupported provider. Choose a listed free discovery provider.")
    return provider["search"](query, max(1, min(limit, MAX_RESULTS)))
