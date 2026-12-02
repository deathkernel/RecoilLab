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
    CleanupBatchRead,
    CleanupPreviewResponse,
    CleanupRecordRead,
    EnrichmentPreviewResponse,
    EnrichmentRowResult,
    FirearmJsonFile,
    ImportPreviewResponse,
    ImportRowResult,
)


def make_slug(value: str) -> str:
    normalized = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", normalized.lower())).strip("-")[:220]


def _source_value(reference, field: str):
    """Read source metadata from validated models and defensive dict inputs alike."""
    if isinstance(reference, dict):
        return reference.get(field)
    return getattr(reference, field, None)


def list_cleanup_batches(db: Session) -> list[CleanupBatchRead]:
    """List JSON-import datasets and counts without changing catalogue data."""
    rows = db.execute(
        select(Firearm.id, Firearm.publication_status, EditorialRevision.changes)
        .join(EditorialRevision, EditorialRevision.firearm_id == Firearm.id)
        .where(EditorialRevision.action == "json_imported")
    ).all()
    batches: dict[str, dict[int, str]] = {}
    for firearm_id, status, changes in rows:
        dataset_id = changes.get("dataset_id") if isinstance(changes, dict) else None
        if not isinstance(dataset_id, str) or not dataset_id:
            continue
        batches.setdefault(dataset_id, {})[firearm_id] = status
    return [
        CleanupBatchRead(
            dataset_id=dataset_id,
            record_count=len(records),
            draft_count=sum(status == "draft" for status in records.values()),
            non_draft_count=sum(status != "draft" for status in records.values()),
        )
        for dataset_id, records in sorted(batches.items())
    ]


def preview_seed_cleanup(db: Session, dataset_id: str) -> CleanupPreviewResponse:
    """Return exact records tagged by a JSON import batch; never delete in preview."""
    rows = db.execute(
        select(Firearm.id, Firearm.name, Firearm.slug, Firearm.publication_status)
        .join(EditorialRevision, EditorialRevision.firearm_id == Firearm.id)
        .where(EditorialRevision.action == "json_imported")
        .order_by(Firearm.id.asc())
    ).all()
    matched: dict[int, CleanupRecordRead] = {}
    for firearm_id, name, slug, status in rows:
        revision_changes = db.scalars(
            select(EditorialRevision.changes).where(
                EditorialRevision.firearm_id == firearm_id,
                EditorialRevision.action == "json_imported",
            )
        ).all()
        if any(
            isinstance(changes, dict) and changes.get("dataset_id") == dataset_id
            for changes in revision_changes
        ):
            matched[firearm_id] = CleanupRecordRead(
                id=firearm_id, name=name, slug=slug, publication_status=status
            )
    records = sorted(matched.values(), key=lambda item: item.id)
    deletable = sum(item.publication_status == "draft" for item in records)
    blocked = len(records) - deletable
    warnings = []
    if blocked:
        warnings.append("Non-draft records are excluded from cleanup and require manual review.")
    if not records:
        warnings.append("No firearm records were found for this import dataset ID.")
    return CleanupPreviewResponse(
        dataset_id=dataset_id,
        total=len(records),
        deletable=deletable,
        blocked=blocked,
        records=records,
        warnings=warnings,
    )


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

    warnings = []
    if payload.record_count is not None and payload.record_count != len(payload.firearms):
        # Keep dataset-level metadata warnings separate from positional record rows.
        warnings.append(
            f"record_count says {payload.record_count}, but the file contains {len(payload.firearms)} records."
        )

    return ImportPreviewResponse(
        dataset_id=payload.dataset_id, total=len(payload.firearms),
        valid=valid, duplicates=duplicates, invalid=invalid, rows=rows,
        warnings=warnings, can_import=valid > 0,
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
    # Preview rows are positional: a set of slugs is unsafe because repeated
    # slugs would make every matching input row appear valid at commit time.
    row_statuses = {row.row: row.status for row in preview.rows if row.row > 0}
    imported: list[dict] = []

    try:
        for index, item in enumerate(payload.firearms, start=1):
            if row_statuses.get(index) != "valid":
                continue
            slug = item.slug or make_slug(item.name)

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
                raw_url = _source_value(reference, "url")
                source_url = str(raw_url) if raw_url else None
                source = None
                if source_url:
                    source = db.scalar(select(Source).where(Source.url == source_url))
                if source is None:
                    source = Source(
                        source_type="website",
                        title=_source_value(reference, "title"),
                        author=_source_value(reference, "author"),
                        publisher=_source_value(reference, "publisher"),
                        published_year=_source_value(reference, "published_year"),
                        url=source_url,
                        notes="Licence: " + (_source_value(reference, "license_note") or "not stated")
                        + " | Claim scope: " + (_source_value(reference, "claim_scope") or "not specified")
                        + " | Import verification: " + (_source_value(reference, "verification_status") or "needs_editorial_verification"),
                    )
                    db.add(source)
                    db.flush()
                # A source without a URL is retained as source metadata only.
                # It cannot support a source assertion until it can be identified.
                claim = item.summary or item.historical_background or item.development_history
                if source_url and claim and len(claim.strip()) >= 10:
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


def _is_empty(value) -> bool:
    return value is None or value == "" or value == [] or value == {}


def _enrichment_values(firearm: Firearm, item) -> list[dict]:
    values = [
        ("manufacturer", firearm.manufacturer.name if firearm.manufacturer else None, item.manufacturer),
        ("country", firearm.country.name if firearm.country else None, item.country),
        ("category", firearm.category.name if firearm.category else None, item.category),
        ("introduction_year", firearm.introduction_year, item.introduction_year),
        ("summary", firearm.summary, item.summary),
        ("historical_background", firearm.historical_background, item.historical_background),
        ("development_history", firearm.development_history, item.development_history),
        ("service_history", firearm.service_history, item.service_history),
        ("production_history", firearm.production_history, item.production_history),
        ("operating_mechanism", firearm.operating_mechanism, item.operating_mechanism),
        ("action_type", firearm.action_type, item.action_type),
        ("technical_data", firearm.technical_data or [], item.technical_data),
        ("technical_features", firearm.technical_features or [], item.technical_features),
        ("dimensions", firearm.dimensions or [], item.dimensions),
        ("cartridges", sorted(cartridge.name for cartridge in firearm.cartridges), sorted(item.cartridges)),
    ]
    changes = []
    for field, existing, incoming in values:
        if _is_empty(incoming):
            continue
        if _is_empty(existing):
            action = "fill_missing" if firearm.publication_status == "draft" else "stage_for_review"
        elif existing == incoming or (
            isinstance(existing, str) and isinstance(incoming, str)
            and existing.strip().casefold() == incoming.strip().casefold()
        ):
            action = "already_present"
        else:
            action = "preserve_conflict"
        changes.append({
            "field": field,
            "existing_value": existing,
            "incoming_value": incoming,
            "action": action,
        })

    linked_source_urls = {
        assertion.source.url for assertion in firearm.assertions
        if assertion.source and assertion.source.url
    }
    for source in item.sources:
        raw_url = _source_value(source, "url")
        url = str(raw_url) if raw_url else None
        if not url:
            title = _source_value(source, "title") or "Untitled source"
            changes.append({
                "field": "source:missing:" + title,
                "existing_value": None,
                "incoming_value": title,
                "action": "missing_source_url",
            })
            continue
        changes.append({
            "field": "source:" + url,
            "existing_value": url if url in linked_source_urls else None,
            "incoming_value": url,
            "action": "already_present" if url in linked_source_urls else "link_source",
        })
    return changes


def preview_enrichment(db: Session, payload: FirearmJsonFile) -> EnrichmentPreviewResponse:
    rows: list[EnrichmentRowResult] = []
    seen_slugs: set[str] = set()
    matched = enrichable = unchanged = not_found = fields_to_add = conflicts = 0

    for index, item in enumerate(payload.firearms, start=1):
        slug = item.slug or make_slug(item.name)
        if slug in seen_slugs:
            rows.append(EnrichmentRowResult(
                row=index, name=item.name, slug=slug, status="duplicate",
                messages=["This slug already appears earlier in the enrichment file; only the first row is processed."],
            ))
            continue
        seen_slugs.add(slug)
        firearm = db.scalar(select(Firearm).where(Firearm.slug == slug))
        if firearm is None:
            not_found += 1
            rows.append(EnrichmentRowResult(
                row=index, name=item.name, slug=slug, status="not_found",
                messages=["No existing catalogue record matches this slug; enrichment will not create a new firearm."],
            ))
            continue

        matched += 1
        changes = _enrichment_values(firearm, item)
        additions = sum(change["action"] in {"fill_missing", "link_source", "stage_for_review"} for change in changes)
        row_conflicts = sum(change["action"] == "preserve_conflict" for change in changes)
        fields_to_add += additions
        conflicts += row_conflicts
        if additions:
            enrichable += 1
            status = "enrichable"
        else:
            unchanged += 1
            status = "unchanged"
        rows.append(EnrichmentRowResult(
            row=index, name=firearm.name, slug=slug, status=status, changes=changes,
            messages=(
                ["Existing populated fields will be preserved; differing incoming values are recorded as conflicts."]
                if row_conflicts else []
            ),
        ))

    return EnrichmentPreviewResponse(
        dataset_id=payload.dataset_id, total=len(payload.firearms), matched=matched,
        enrichable=enrichable, unchanged=unchanged, not_found=not_found,
        fields_to_add=fields_to_add, conflicts=conflicts, rows=rows,
        can_enrich=fields_to_add > 0,
    )


def _proposal_already_pending(db: Session, firearm_id: int, proposal: dict) -> bool:
    """Avoid creating the same unreviewed proposal in repeated enrichment runs."""
    revisions = db.scalars(select(EditorialRevision.changes).where(
        EditorialRevision.firearm_id == firearm_id,
        EditorialRevision.action == "json_enriched",
    )).all()
    for changes in revisions:
        if not isinstance(changes, dict):
            continue
        for existing in changes.get("pending_proposals", []):
            if (
                isinstance(existing, dict)
                and existing.get("field") == proposal.get("field")
                and existing.get("incoming") == proposal.get("incoming")
            ):
                return True
    return False


def commit_enrichment(db: Session, payload: FirearmJsonFile, actor: AdminUser) -> dict:
    preview = preview_enrichment(db, payload)
    rows_by_index = {row.row: row for row in preview.rows}
    updated_records: list[dict] = []
    fields_added = conflicts_preserved = sources_linked = unchanged_count = staged_for_review = 0

    try:
        for index, item in enumerate(payload.firearms, start=1):
            slug = item.slug or make_slug(item.name)
            preview_row = rows_by_index.get(index)
            if preview_row is None or preview_row.status in {"not_found", "duplicate"}:
                continue
            firearm = db.scalar(select(Firearm).where(Firearm.slug == slug))
            if firearm is None:
                continue

            added_fields: list[str] = []
            preserved_conflicts: list[dict] = []
            pending_proposals: list[dict] = []
            row_sources_linked = 0
            for change in preview_row.changes:
                if change.action == "fill_missing":
                    field = change.field
                    incoming = change.incoming_value
                    if field == "manufacturer":
                        country = firearm.country or _get_or_create_country(db, item.country)
                        firearm.manufacturer = _get_or_create_manufacturer(db, item.manufacturer, country)
                    elif field == "country":
                        firearm.country = _get_or_create_country(db, item.country)
                    elif field == "category":
                        firearm.category = _get_or_create_category(db, item.category)
                    elif field == "cartridges":
                        firearm.cartridges = [_get_or_create_cartridge(db, name) for name in item.cartridges]
                    else:
                        setattr(firearm, field, incoming)
                    added_fields.append(field)
                    fields_added += 1
                elif change.action == "stage_for_review":
                    proposal = {
                        "field": change.field,
                        "incoming": change.incoming_value,
                    }
                    if not _proposal_already_pending(db, firearm.id, proposal):
                        pending_proposals.append(proposal)
                        staged_for_review += 1
                elif change.action == "preserve_conflict":
                    preserved_conflicts.append({
                        "field": change.field,
                        "existing": change.existing_value,
                        "incoming": change.incoming_value,
                    })
                    conflicts_preserved += 1
                elif change.action == "link_source":
                    reference = next(
                        source for source in item.sources
                        if ("source:" + str(_source_value(source, "url"))) == change.field
                    )
                    source_url = str(_source_value(reference, "url"))
                    source = db.scalar(select(Source).where(Source.url == source_url))
                    if source is None:
                        source = Source(
                            source_type="reference",
                            title=_source_value(reference, "title"),
                            author=_source_value(reference, "author"),
                            publisher=_source_value(reference, "publisher"),
                            published_year=_source_value(reference, "published_year"),
                            url=source_url,
                            notes=(
                                "Licence: " + (_source_value(reference, "license_note") or "not stated")
                                + " | Claim scope: " + (_source_value(reference, "claim_scope") or "not specified")
                                + " | Import verification: "
                                + (_source_value(reference, "verification_status") or "needs_editorial_verification")
                            ),
                        )
                        db.add(source)
                        db.flush()

                    claim_parts = [
                        f"{label}: {value}" for label, value in (
                            ("Summary", item.summary),
                            ("Historical background", item.historical_background),
                            ("Development history", item.development_history),
                            ("Service history", item.service_history),
                            ("Production history", item.production_history),
                            ("Introduction year", item.introduction_year),
                            ("Operating mechanism", item.operating_mechanism),
                            ("Action type", item.action_type),
                            ("Technical data", item.technical_data),
                            ("Technical features", item.technical_features),
                            ("Dimensions", item.dimensions),
                            ("Cartridges", item.cartridges),
                        ) if not _is_empty(value)
                    ]
                    claim_text = "\n".join(claim_parts) or (
                        "Reference linked for editorial research. Claim scope: "
                        + (_source_value(reference, "claim_scope") or "not specified")
                    )
                    claim_text = claim_text[:20000]
                    existing_assertion = db.scalar(select(SourceAssertion.id).where(
                        SourceAssertion.firearm_id == firearm.id,
                        SourceAssertion.source_id == source.id,
                        SourceAssertion.claim_text == claim_text,
                    ))
                    if existing_assertion is None:
                        db.add(SourceAssertion(
                            firearm_id=firearm.id, source_id=source.id,
                            claim_text=claim_text[:20000], claim_type="historical",
                            confidence="unassessed", verification_status="unverified",
                        ))
                        row_sources_linked += 1
                        sources_linked += 1

            if added_fields or preserved_conflicts or pending_proposals or row_sources_linked:
                db.add(EditorialRevision(
                    firearm_id=firearm.id,
                    actor_user_id=actor.id,
                    action="json_enriched",
                    from_status=firearm.publication_status,
                    to_status=firearm.publication_status,
                    changes={
                        "dataset_id": payload.dataset_id,
                        "fields_added": added_fields,
                        "conflicts_preserved": preserved_conflicts,
                        "pending_proposals": pending_proposals,
                        "sources_linked": row_sources_linked,
                        "publication_status_unchanged": True,
                    },
                ))
                updated_records.append({"id": firearm.id, "name": firearm.name, "slug": firearm.slug})
            else:
                unchanged_count += 1

        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Enrichment conflicted with a catalogue constraint. No changes were committed; refresh the preview.") from exc
    except Exception:
        db.rollback()
        raise

    return {
        "dataset_id": payload.dataset_id,
        "updated_count": len(updated_records),
        "unchanged_count": unchanged_count + preview.not_found,
        "fields_added": fields_added,
        "conflicts_preserved": conflicts_preserved,
        "staged_for_review": staged_for_review,
        "sources_linked": sources_linked,
        "records": updated_records,
        "publication_status": "unchanged",
    }
