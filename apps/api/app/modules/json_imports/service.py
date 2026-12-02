import re
import unicodedata

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.entities import (
    AdminUser,
    Cartridge,
    Category,
    Country,
    EditorialRevision,
    Firearm,
    Manufacturer,
    Source,
    SourceAssertion,
)
from app.modules.json_imports.schemas import (
    FirearmJsonFile,
    ImportPreviewResponse,
    ImportRowResult,
)


def make_slug(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", normalized.lower())).strip("-")[:220]


def preview_import(db: Session, payload: FirearmJsonFile) -> ImportPreviewResponse:
    seen: set[str] = set()
    rows: list[ImportRowResult] = []
    valid = duplicates = invalid = 0

    for index, item in enumerate(payload.firearms, start=1):
        slug = item.slug or make_slug(item.name)
        messages: list[str] = []
        if not slug or len(slug) < 2:
            messages.append("Could not generate a valid slug.")
        if slug in seen:
            messages.append("Duplicate slug inside this JSON file.")
            status = "duplicate"
            duplicates += 1
        else:
            seen.add(slug)
            existing = db.scalar(select(Firearm.id).where(Firearm.slug == slug))
            if existing is not None:
                messages.append("A firearm with this slug already exists in the catalogue.")
                status = "duplicate"
                duplicates += 1
            elif messages:
                status = "invalid"
                invalid += 1
            else:
                status = "valid"
                valid += 1
        rows.append(ImportRowResult(row=index, name=item.name, slug=slug, status=status, messages=messages))

    if payload.record_count is not None and payload.record_count != len(payload.firearms):
        # A metadata mismatch is reported without invalidating otherwise valid records.
        rows.insert(0, ImportRowResult(
            row=0, name="Dataset metadata", slug="", status="warning",
            messages=[f"record_count says {payload.record_count}, but the file contains {len(payload.firearms)} records."],
        ))

    return ImportPreviewResponse(
        dataset_id=payload.dataset_id, total=len(payload.firearms),
        valid=valid, duplicates=duplicates, invalid=invalid, rows=rows,
        can_import=valid > 0,
    )


def _get_or_create_country(db: Session, name: str | None) -> Country | None:
    if not name:
        return None
    record = db.scalar(select(Country).where(func.lower(Country.name) == name.lower()))
    if record:
        return record
    record = Country(name=name)
    db.add(record)
    db.flush()
    return record


def _get_or_create_category(db: Session, name: str | None) -> Category | None:
    if not name:
        return None
    record = db.scalar(select(Category).where(func.lower(Category.name) == name.lower()))
    if record:
        return record
    slug = make_slug(name)
    record = db.scalar(select(Category).where(Category.slug == slug))
    if record:
        return record
    record = Category(name=name, slug=slug)
    db.add(record)
    db.flush()
    return record


def _get_or_create_manufacturer(db: Session, name: str | None, country: Country | None) -> Manufacturer | None:
    if not name:
        return None
    record = db.scalar(select(Manufacturer).where(func.lower(Manufacturer.name) == name.lower()))
    if record:
        if record.country_id is None and country is not None:
            record.country = country
        return record
    record = Manufacturer(name=name, slug=make_slug(name), country=country)
    db.add(record)
    db.flush()
    return record


def _get_or_create_cartridge(db: Session, name: str) -> Cartridge:
    record = db.scalar(select(Cartridge).where(func.lower(Cartridge.name) == name.lower()))
    if record:
        return record
    record = Cartridge(name=name)
    db.add(record)
    db.flush()
    return record


def commit_import(db: Session, payload: FirearmJsonFile, actor: AdminUser) -> dict:
    preview = preview_import(db, payload)
    allowed = {row.slug for row in preview.rows if row.status == "valid"}
    imported: list[dict] = []

    try:
        for item in payload.firearms:
            slug = item.slug or make_slug(item.name)
            if slug not in allowed:
                continue

            country = _get_or_create_country(db, item.country)
            category = _get_or_create_category(db, item.category)
            manufacturer = _get_or_create_manufacturer(db, item.manufacturer, country)
            cartridges = [_get_or_create_cartridge(db, value) for value in item.cartridges]

            firearm = Firearm(
                name=item.name,
                slug=slug,
                category=category,
                manufacturer=manufacturer,
                country=country,
                introduction_year=item.introduction_year,
                summary=item.summary,
                historical_background=item.historical_background,
                development_history=item.development_history,
                service_history=item.service_history,
                production_history=item.production_history,
                operating_mechanism=item.operating_mechanism,
                action_type=item.action_type,
                technical_data=item.technical_data,
                technical_features=item.technical_features,
                dimensions=item.dimensions,
                publication_status="draft",
            )
            firearm.cartridges = cartridges
            db.add(firearm)
            db.flush()

            for reference in item.sources:
                source_url = str(reference.url) if reference.url else None
                source = None
                if source_url:
                    source = db.scalar(select(Source).where(Source.url == source_url))
                if source is None:
                    source = Source(
                        source_type="website",
                        title=reference.title,
                        author=reference.author,
                        publisher=reference.publisher,
                        published_year=reference.published_year,
                        url=source_url,
                        notes="Licence: " + (reference.license_note or "not stated")
                        + " | Claim scope: " + (reference.claim_scope or "not specified")
                        + " | Import verification: " + (reference.verification_status or "needs_editorial_verification"),
                    )
                    db.add(source)
                    db.flush()
                claim = item.summary or item.historical_background or item.development_history
                if claim and len(claim.strip()) >= 10:
                    db.add(SourceAssertion(
                        firearm_id=firearm.id,
                        source_id=source.id,
                        claim_text=claim[:5000],
                        claim_type="historical",
                        confidence="unassessed",
                        verification_status="unverified",
                    ))

            db.add(EditorialRevision(
                firearm_id=firearm.id,
                actor_user_id=actor.id,
                action="json_imported",
                from_status=None,
                to_status="draft",
                changes={"dataset_id": payload.dataset_id, "source_count": len(item.sources)},
            ))
            imported.append({"name": firearm.name, "id": firearm.id, "slug": firearm.slug})

        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Import conflicted with an existing catalogue record. No records were imported; refresh the preview.") from exc
    except Exception:
        db.rollback()
        raise

    return {
        "dataset_id": payload.dataset_id,
        "imported_count": len(imported),
        "skipped_count": preview.duplicates + preview.invalid,
        "records": imported,
        "publication_status": "draft",
    }
