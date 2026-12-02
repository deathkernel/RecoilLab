"""Bulk-import firearm model discovery records from Wikidata into the draft queue.

Wikidata is a community-maintained secondary knowledge base. This importer uses
its structured data for discovery only: all resulting firearm records and claim
assertions remain drafts/unverified until RecoilLab editors review them.
No images or technical specifications are imported.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
import unicodedata
from dataclasses import dataclass
from datetime import date
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.entities import (
    Category,
    Country,
    Firearm,
    Manufacturer,
    Source,
    SourceAssertion,
)

WIKIDATA_ENDPOINT = "https://query-next.wikidata.org/sparql"
USER_AGENT = (
    "RecoilLab-Wikidata-Importer/1.0 "
    "(https://github.com/deathkernel/RecoilLab; educational research archive)"
)
DEFAULT_LIMIT = 2500
MAX_LIMIT = 2500
DEFAULT_PAGE_SIZE = 200

# Q12796 is Wikidata's firearm class. The P31/P279* path follows direct
# instances and instances of subclasses, matching Wikidata's own tutorial.
SPARQL_TEMPLATE = r"""
SELECT DISTINCT
  ?item
  ?itemLabel
  ?description
  ?typeLabel
  ?manufacturerLabel
  ?countryLabel
  ?inception
WHERE {
  ?item wdt:P31/wdt:P279* wd:Q12796 ;
        rdfs:label ?itemLabel .
  FILTER(LANG(?itemLabel) = "en")

  OPTIONAL {
    ?item schema:description ?description .
    FILTER(LANG(?description) = "en")
  }
  OPTIONAL {
    ?item wdt:P31 ?type .
    ?type rdfs:label ?typeLabel .
    FILTER(LANG(?typeLabel) = "en")
  }
  OPTIONAL {
    ?item wdt:P176 ?manufacturer .
    ?manufacturer rdfs:label ?manufacturerLabel .
    FILTER(LANG(?manufacturerLabel) = "en")
  }
  OPTIONAL {
    ?item wdt:P495 ?country .
    ?country rdfs:label ?countryLabel .
    FILTER(LANG(?countryLabel) = "en")
  }
  OPTIONAL { ?item wdt:P571 ?inception . }
}
ORDER BY ?item
LIMIT __LIMIT__
OFFSET __OFFSET__"""

CATEGORY_DEFINITIONS: dict[str, tuple[str, str, str | None]] = {
    "handguns": ("Handguns", "Handheld firearm records.", None),
    "pistols": ("Pistols", "Pistol category records.", "handguns"),
    "revolvers": ("Revolvers", "Revolver category records.", "handguns"),
    "rifles": ("Rifles", "Shoulder-fired rifled firearm records.", None),
    "shotguns": ("Shotguns", "Shotgun category records.", None),
    "submachine-guns": ("Submachine guns", "Submachine gun records.", None),
    "machine-guns": ("Machine guns", "Machine gun records.", None),
    "early-firearms": ("Early firearms", "Historical firearm families and early mechanisms.", None),
    "other-firearms": ("Other firearms", "Firearm models not confidently assigned to another category.", None),
}


@dataclass(frozen=True)
class WikidataFirearm:
    qid: str
    name: str
    description: str | None
    type_labels: tuple[str, ...]
    manufacturer: str | None
    country: str | None
    inception: str | None


def slugify(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-z0-9]+", "-", normalized.lower()).strip("-")
    return slug[:180].strip("-")


def extract_qid(uri: str) -> str | None:
    match = re.search(r"/entity/(Q\d+)$", uri)
    return match.group(1) if match else None


def _binding_value(binding: dict[str, Any], key: str) -> str | None:
    value = binding.get(key, {}).get("value")
    if not isinstance(value, str):
        return None
    value = value.strip()
    return value or None


def _split_values(value: str | None) -> tuple[str, ...]:
    if not value:
        return ()
    return tuple(dict.fromkeys(part.strip() for part in value.split("|") if part.strip()))


def _first_value(value: str | None) -> str | None:
    values = _split_values(value)
    return values[0] if values else None


def _merge_records(
    existing: WikidataFirearm, incoming: WikidataFirearm
) -> WikidataFirearm:
    """Merge duplicate QIDs without discarding metadata split across result pages."""
    return WikidataFirearm(
        qid=existing.qid,
        name=existing.name or incoming.name,
        description=existing.description or incoming.description,
        type_labels=tuple(dict.fromkeys((*existing.type_labels, *incoming.type_labels))),
        manufacturer=existing.manufacturer or incoming.manufacturer,
        country=existing.country or incoming.country,
        inception=existing.inception or incoming.inception,
    )


def parse_bindings(bindings: list[dict[str, Any]]) -> list[WikidataFirearm]:
    """Convert raw SPARQL bindings to unique, validated QID records."""
    records: dict[str, WikidataFirearm] = {}
    for binding in bindings:
        qid = extract_qid(_binding_value(binding, "item") or "")
        name = _binding_value(binding, "itemLabel")
        if not qid or not name:
            continue
        record = WikidataFirearm(
            qid=qid,
            name=name[:200],
            description=(_binding_value(binding, "description") or "")[:4000] or None,
            type_labels=_split_values(
                _binding_value(binding, "typeLabels") or _binding_value(binding, "typeLabel")
            ),
            manufacturer=(
                _first_value(_binding_value(binding, "manufacturerLabels"))
                or _binding_value(binding, "manufacturerLabel")
            ),
            country=(
                _first_value(_binding_value(binding, "countryLabels"))
                or _binding_value(binding, "countryLabel")
            ),
            inception=_binding_value(binding, "inception"),
        )
        previous = records.get(qid)
        records[qid] = _merge_records(previous, record) if previous else record
    return list(records.values())



# Exclude items that Wikidata may classify under firearms but that are not
# actual functional firearms. Keep this deliberately explicit: terms such as
# "model" alone are not excluded because they are part of real model names.
EXCLUDED_ITEM_PATTERNS = (
    re.compile(r"\btoy\b", re.IGNORECASE),
    re.compile(r"\bairsoft\b", re.IGNORECASE),
    re.compile(r"\bpaintball\b", re.IGNORECASE),
    re.compile(r"\b(?:non[- ]?functional|inert|display|decorative)\s+(?:firearm\s+)?replica\b", re.IGNORECASE),
    re.compile(r"\b(?:decorative|ornamental)\s+(?:firearm\s+)?(?:model|replica|gun)\b", re.IGNORECASE),
    re.compile(r"\bnon[- ]?functional\b", re.IGNORECASE),
    re.compile(r"\binert\b", re.IGNORECASE),
    re.compile(r"\bdummy\b", re.IGNORECASE),
    re.compile(r"\bcutaway\b", re.IGNORECASE),
    re.compile(r"\btraining model\b", re.IGNORECASE),
    re.compile(r"\b(?:film|movie|theatrical) prop\b", re.IGNORECASE),
    re.compile(r"\bprop gun\b", re.IGNORECASE),
    re.compile(r"\bwater gun\b", re.IGNORECASE),
    re.compile(r"\bcap gun\b", re.IGNORECASE),
    re.compile(r"\bbb gun\b", re.IGNORECASE),
)


def exclusion_reason(record: WikidataFirearm) -> str | None:
    """Return the matching exclusion term for toys, replicas, and non-firearms."""
    searchable_text = " ".join(
        (record.name, record.description or "", *record.type_labels)
    )
    for pattern in EXCLUDED_ITEM_PATTERNS:
        match = pattern.search(searchable_text)
        if match:
            return match.group(0)
    return None


def filter_firearm_records(
    records: list[WikidataFirearm],
) -> tuple[list[WikidataFirearm], list[tuple[WikidataFirearm, str]]]:
    """Split fetched Wikidata items into eligible firearms and excluded items."""
    included: list[WikidataFirearm] = []
    excluded: list[tuple[WikidataFirearm, str]] = []
    for record in records:
        reason = exclusion_reason(record)
        if reason:
            excluded.append((record, reason))
        else:
            included.append(record)
    return included, excluded


def choose_category_slug(record: WikidataFirearm) -> str:
    """Classify conservatively from the imported label/description/type labels."""
    text = " ".join((record.name, record.description or "", *record.type_labels)).casefold()
    text = re.sub(r"[_-]+", " ", text)

    if any(term in text for term in (
        "early firearm", "matchlock", "flintlock", "wheellock", "wheel lock",
        "arquebus", "harquebus", "blunderbuss", "hand cannon", "muzzleloader",
        "muzzle loader", "percussion cap", "musket",
    )):
        return "early-firearms"
    if any(term in text for term in (
        "submachine gun", "sub-machine gun", "machine pistol", "personal defense weapon",
    )):
        return "submachine-guns"
    if any(term in text for term in (
        "machine gun", "machinegun", "light machine", "heavy machine",
        "general-purpose machine", "gatling gun",
    )):
        return "machine-guns"
    if "shotgun" in text:
        return "shotguns"
    if "revolver" in text:
        return "revolvers"
    if any(term in text for term in ("pistol", "handgun", "derringer")):
        return "pistols"
    if any(term in text for term in (
        "rifle", "carbine", "sniper", "battle rifle", "assault rifle", "marksman rifle",
    )):
        return "rifles"
    return "other-firearms"


def build_sparql_query(limit: int, offset: int) -> str:
    """Insert paging values without interpreting SPARQL's own braces."""
    return SPARQL_TEMPLATE.replace("__LIMIT__", str(limit)).replace("__OFFSET__", str(offset))


def _request_page(offset: int, limit: int, attempts: int = 4) -> list[dict[str, Any]]:
    query = build_sparql_query(limit=limit, offset=offset)
    url = WIKIDATA_ENDPOINT + "?" + urlencode({"query": query, "timeout": "45s"})
    request = Request(
        url,
        headers={
            "Accept": "application/sparql-results+json",
            "User-Agent": USER_AGENT,
        },
    )

    for attempt in range(attempts):
        try:
            with urlopen(request, timeout=55) as response:
                payload = json.loads(response.read().decode("utf-8"))
            bindings = payload.get("results", {}).get("bindings", [])
            if not isinstance(bindings, list):
                raise ValueError("Wikidata returned an unexpected SPARQL result shape")
            return bindings
        except HTTPError as exc:
            retry_after = exc.headers.get("Retry-After")
            if exc.code not in {429, 500, 502, 503, 504} or attempt == attempts - 1:
                # Preserve the endpoint's short error response so malformed-query
                # and service errors can be diagnosed from the user's console.
                try:
                    detail = exc.read(2000).decode("utf-8", errors="replace").strip()
                except Exception:
                    detail = ""
                if detail:
                    detail = " ".join(detail.split())[:1200]
                suffix = f": {detail}" if detail else ""
                raise RuntimeError(
                    f"Wikidata API request failed with HTTP {exc.code}{suffix}"
                ) from exc
            delay = int(retry_after) if retry_after and retry_after.isdigit() else min(5 * (2 ** attempt), 30)
            print(f"Wikidata throttled the request; retrying in {delay}s.", file=sys.stderr)
            time.sleep(delay)
        except (URLError, TimeoutError, json.JSONDecodeError) as exc:
            if attempt == attempts - 1:
                raise RuntimeError(f"Could not retrieve data from Wikidata: {exc}") from exc
            time.sleep(min(3 * (2 ** attempt), 20))
    return []


def fetch_wikidata_records(limit: int = DEFAULT_LIMIT, page_size: int = DEFAULT_PAGE_SIZE) -> list[WikidataFirearm]:
    if not 1 <= limit <= MAX_LIMIT:
        raise ValueError(f"Limit must be between 1 and {MAX_LIMIT}")
    if not 1 <= page_size <= 500:
        raise ValueError("Page size must be between 1 and 500")

    records: dict[str, WikidataFirearm] = {}
    offset = 0
    while offset < limit:
        current_size = min(page_size, limit - offset)
        print(f"Querying Wikidata: offset {offset}, batch {current_size}...")
        bindings = _request_page(offset, current_size)
        page_records = parse_bindings(bindings)
        for item in page_records:
            previous = records.get(item.qid)
            records[item.qid] = _merge_records(previous, item) if previous else item
        if len(bindings) < current_size:
            break
        offset += current_size
        # Keep requests sequential and comfortably below the public service rate limit.
        time.sleep(1.0)
    return list(records.values())


def _get_or_create_category(session: Session, slug: str, cache: dict[str, Category]) -> Category:
    if slug in cache:
        return cache[slug]
    name, description, parent_slug = CATEGORY_DEFINITIONS[slug]
    parent = _get_or_create_category(session, parent_slug, cache) if parent_slug else None
    category = session.scalar(select(Category).where(Category.slug == slug))
    if category is None:
        category = Category(name=name, slug=slug, description=description, parent=parent)
        session.add(category)
        session.flush()
    cache[slug] = category
    return category


def _get_or_create_country(session: Session, name: str | None, cache: dict[str, Country]) -> Country | None:
    if not name:
        return None
    key = name.casefold()
    if key in cache:
        return cache[key]
    country = session.scalar(select(Country).where(func.lower(Country.name) == key))
    if country is None:
        country = Country(name=name[:160])
        session.add(country)
        session.flush()
    cache[key] = country
    return country


def _get_or_create_manufacturer(session: Session, name: str | None, qid: str, cache: dict[str, Manufacturer]) -> Manufacturer | None:
    if not name:
        return None
    key = name.casefold()
    if key in cache:
        return cache[key]
    manufacturer = session.scalar(
        select(Manufacturer).where(func.lower(Manufacturer.name) == key)
    )
    if manufacturer is None:
        base_slug = slugify(name) or f"manufacturer-{qid.lower()}"
        slug = base_slug
        if session.scalar(select(Manufacturer.id).where(Manufacturer.slug == slug)) is not None:
            slug = f"{base_slug[:180]}-{qid.lower()}"
        manufacturer = Manufacturer(name=name[:200], slug=slug[:220])
        session.add(manufacturer)
        session.flush()
    cache[key] = manufacturer
    return manufacturer


def _get_or_create_source(session: Session, record: WikidataFirearm, cache: dict[str, Source]) -> Source:
    url = f"https://www.wikidata.org/wiki/{record.qid}"
    if url in cache:
        return cache[url]
    source = session.scalar(select(Source).where(Source.url == url))
    if source is None:
        source = Source(
            source_type="website",
            title=f"Wikidata item — {record.name}"[:500],
            publisher="Wikidata contributors",
            url=url,
            accessed_on=date.today(),
            notes=(
                "Community-maintained structured-data discovery record. "
                "Use as a starting point only; inspect the item's individual references "
                "and corroborate material claims with primary or specialist sources "
                "before editorial approval."
            ),
        )
        session.add(source)
        session.flush()
    cache[url] = source
    return source


def _add_unverified_claim(
    session: Session,
    *,
    firearm: Firearm,
    source: Source,
    claim_text: str,
    claim_type: str,
) -> None:
    existing = session.scalar(
        select(SourceAssertion.id).where(
            SourceAssertion.firearm_id == firearm.id,
            SourceAssertion.source_id == source.id,
            SourceAssertion.claim_text == claim_text,
        )
    )
    if existing is None:
        session.add(
            SourceAssertion(
                firearm=firearm,
                source=source,
                claim_text=claim_text,
                claim_type=claim_type,
                confidence="unassessed",
                verification_status="unverified",
                reviewer_notes=(
                    "Bulk discovery import from Wikidata. Verify independently before "
                    "changing the claim status or publishing this firearm record."
                ),
            )
        )


def _unique_firearm_slug(session: Session, name: str, qid: str) -> str:
    base = slugify(name) or f"firearm-{qid.lower()}"
    slug = base[:220]
    if session.scalar(select(Firearm.id).where(Firearm.slug == slug)) is None:
        return slug
    suffix = qid.lower()
    return f"{base[:220-len(suffix)-1]}-{suffix}"


def import_records(session: Session, records: list[WikidataFirearm], *, dry_run: bool = False) -> dict[str, int]:
    eligible_records, excluded_records = filter_firearm_records(records)
    stats = {
        "fetched": len(records),
        "excluded": len(excluded_records),
        "eligible": len(eligible_records),
        "created": 0,
        "enriched_existing": 0,
        "already_imported": 0,
    }
    if dry_run:
        return stats

    category_cache: dict[str, Category] = {}
    country_cache: dict[str, Country] = {}
    manufacturer_cache: dict[str, Manufacturer] = {}
    source_cache: dict[str, Source] = {}

    for record in eligible_records:
        category = _get_or_create_category(session, choose_category_slug(record), category_cache)
        country = _get_or_create_country(session, record.country, country_cache)
        manufacturer = _get_or_create_manufacturer(session, record.manufacturer, record.qid, manufacturer_cache)
        source = _get_or_create_source(session, record, source_cache)

        linked = session.scalar(
            select(Firearm)
            .join(SourceAssertion, SourceAssertion.firearm_id == Firearm.id)
            .where(SourceAssertion.source_id == source.id)
        )
        if linked is not None:
            stats["already_imported"] += 1
            continue

        firearm = session.scalar(
            select(Firearm).where(func.lower(Firearm.name) == record.name.casefold())
        )
        if firearm is None:
            firearm = Firearm(
                name=record.name,
                slug=_unique_firearm_slug(session, record.name, record.qid),
                publication_status="draft",
                summary=record.description,
                category=category,
                manufacturer=manufacturer,
                country=country,
            )
            session.add(firearm)
            session.flush()
            stats["created"] += 1
        else:
            # Merge only into empty fields; never overwrite an existing editorial record.
            changed = False
            if firearm.category is None:
                firearm.category = category
                changed = True
            if firearm.manufacturer is None and manufacturer is not None:
                firearm.manufacturer = manufacturer
                changed = True
            if firearm.country is None and country is not None:
                firearm.country = country
                changed = True
            if not firearm.summary and record.description:
                firearm.summary = record.description
                changed = True
            if changed:
                stats["enriched_existing"] += 1

        _add_unverified_claim(
            session,
            firearm=firearm,
            source=source,
            claim_text=f'Wikidata identifies "{record.name}" as a firearm record ({record.qid}).',
            claim_type="other",
        )
        if record.description:
            _add_unverified_claim(
                session,
                firearm=firearm,
                source=source,
                claim_text=f'Wikidata description: "{record.description}"',
                claim_type="other",
            )
        if record.manufacturer:
            _add_unverified_claim(
                session,
                firearm=firearm,
                source=source,
                claim_text=f'Wikidata lists "{record.manufacturer}" as a manufacturer of this model.',
                claim_type="attribution",
            )
        if record.country:
            _add_unverified_claim(
                session,
                firearm=firearm,
                source=source,
                claim_text=f'Wikidata lists "{record.country}" as the country of origin for this model.',
                claim_type="other",
            )
        if record.inception:
            _add_unverified_claim(
                session,
                firearm=firearm,
                source=source,
                claim_text=f"Wikidata records the model's inception date as {record.inception}.",
                claim_type="date",
            )
        session.flush()

    return stats


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Import Wikidata firearm discovery records into RecoilLab as drafts."
    )
    parser.add_argument("--limit", type=int, default=DEFAULT_LIMIT, help=f"Maximum records to query (1-{MAX_LIMIT}; default: {DEFAULT_LIMIT}).")
    parser.add_argument("--page-size", type=int, default=DEFAULT_PAGE_SIZE, help="Records per sequential SPARQL request (1-500; default: 200).")
    parser.add_argument("--dry-run", action="store_true", help="Fetch and preview records without writing to the database.")
    args = parser.parse_args()

    try:
        records = fetch_wikidata_records(limit=args.limit, page_size=args.page_size)
        eligible_records, excluded_records = filter_firearm_records(records)
        print(f"Unique Wikidata items retrieved: {len(records)}")
        print(f"Eligible actual/historical firearms: {len(eligible_records)}")
        print(f"Excluded toys, replicas, airsoft and non-functional items: {len(excluded_records)}")
        for item in eligible_records[:20]:
            print(f"  {item.qid}  {item.name}  [{choose_category_slug(item)}]")
        if len(eligible_records) > 20:
            print(f"  ... and {len(eligible_records) - 20} more")
        if excluded_records:
            print("Excluded examples:")
            for item, reason in excluded_records[:10]:
                print(f"  {item.qid}  {item.name}  [excluded: {reason}]")
            if len(excluded_records) > 10:
                print(f"  ... and {len(excluded_records) - 10} more")

        if args.dry_run:
            print("Dry run complete; no database changes made.")
            return 0

        with SessionLocal.begin() as session:
            stats = import_records(session, records)
        print(
            "Import complete — "
            f"created: {stats['created']}, "
            f"enriched existing: {stats['enriched_existing']}, "
            f"already imported: {stats['already_imported']}, "
            f"eligible: {stats['eligible']}, "
            f"excluded: {stats['excluded']}, "
            f"fetched: {stats['fetched']}."
        )
        print("All newly created firearm records remain DRAFT; every imported claim remains UNVERIFIED.")
        print("No photographs or technical specifications were auto-imported.")
        return 0
    except Exception as exc:
        print(f"Import failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
