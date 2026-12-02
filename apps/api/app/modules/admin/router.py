from datetime import UTC, date, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.config import settings
from app.core.database import get_db
from app.core.security import create_access_token, verify_password
from app.models.entities import (
    AdminUser,
    Category,
    Cartridge,
    Designer,
    EditorialRevision,
    Firearm,
    FirearmVariant,
    HistoricalEvent,
    Manufacturer,
    Country,
    MediaAsset,
    Source,
    SourceAssertion,
)
from app.modules.admin.dependencies import get_current_admin, require_contributor, require_editor
from app.modules.admin.schemas import (
    AdminUserRead,
    CartridgeAdminCreate,
    CartridgeAdminRead,
    CartridgeAdminUpdate,
    DesignerAdminCreate,
    DesignerAdminRead,
    DesignerAdminUpdate,
    ManufacturerAdminCreate,
    ManufacturerAdminRead,
    ManufacturerAdminUpdate,
    FirearmAdminCreate,
    FirearmAdminDetail,
    FirearmAdminListItem,
    FirearmAdminRead,
    FirearmAdminUpdate,
    LoginRequest,
    LoginResponse,
    MediaAssetCreate,
    MediaAssetRead,
    MediaAssetReview,
    RevisionRead,
    SourceAssertionCreate,
    SourceAssertionReview,
    SourceCreate,
    VariantAdminCreate,
    VariantAdminRead,
    VariantAdminUpdate,
    HistoricalEventAdminCreate,
    HistoricalEventAdminRead,
    HistoricalEventAdminUpdate,
)
from app.modules.firearms.schemas import AssertionRead, SourceRead

router = APIRouter()


def record_revision(
    db: Session,
    *,
    firearm: Firearm,
    actor: AdminUser,
    action: str,
    from_status: str | None = None,
    to_status: str | None = None,
    changes: dict | None = None,
) -> None:
    db.add(
        EditorialRevision(
            firearm=firearm,
            actor=actor,
            action=action,
            from_status=from_status,
            to_status=to_status,
            changes=changes,
        )
    )


def flush_or_conflict(db: Session, detail: str = "A record with that unique value already exists") -> None:
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=detail) from exc


def commit_or_conflict(db: Session, detail: str = "A record with that unique value already exists") -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=detail) from exc


def get_firearm_or_404(db: Session, firearm_id: int) -> Firearm:
    firearm = db.get(Firearm, firearm_id)
    if firearm is None:
        raise HTTPException(status_code=404, detail="Firearm record not found")
    return firearm


def resolve_firearm_references(
    db: Session,
    *,
    category_id: int | None,
    manufacturer_id: int | None,
    country_id: int | None,
    designer_ids: list[int] | None = None,
) -> list[Designer]:
    """Validate selected catalogue references before changing a firearm."""
    if category_id is not None and db.get(Category, category_id) is None:
        raise HTTPException(status_code=404, detail="Category record not found")
    if manufacturer_id is not None and db.get(Manufacturer, manufacturer_id) is None:
        raise HTTPException(status_code=404, detail="Manufacturer record not found")
    if country_id is not None and db.get(Country, country_id) is None:
        raise HTTPException(status_code=404, detail="Country record not found")
    if designer_ids is None:
        return []
    if len(designer_ids) != len(set(designer_ids)):
        raise HTTPException(status_code=422, detail="Designer IDs must not contain duplicates")
    if not designer_ids:
        return []
    records = db.scalars(select(Designer).where(Designer.id.in_(designer_ids))).all()
    by_id = {record.id: record for record in records}
    if len(by_id) != len(designer_ids):
        raise HTTPException(status_code=404, detail="One or more designer records were not found")
    return [by_id[designer_id] for designer_id in designer_ids]


def resolve_source_records(db: Session, source_ids: list[int] | None) -> list[Source]:
    if source_ids is None:
        return []
    if len(source_ids) != len(set(source_ids)):
        raise HTTPException(status_code=422, detail="Source IDs must not contain duplicates")
    if not source_ids:
        return []
    records = db.scalars(select(Source).where(Source.id.in_(source_ids))).all()
    by_id = {record.id: record for record in records}
    if len(by_id) != len(source_ids):
        raise HTTPException(status_code=404, detail="One or more source records were not found")
    return [by_id[source_id] for source_id in source_ids]


def resolve_cartridge_records(db: Session, cartridge_ids: list[int] | None) -> list[Cartridge]:
    if cartridge_ids is None:
        return []
    if len(cartridge_ids) != len(set(cartridge_ids)):
        raise HTTPException(status_code=422, detail="Cartridge IDs must not contain duplicates")
    if not cartridge_ids:
        return []
    records = db.scalars(select(Cartridge).where(Cartridge.id.in_(cartridge_ids))).all()
    by_id = {record.id: record for record in records}
    if len(by_id) != len(cartridge_ids):
        raise HTTPException(status_code=404, detail="One or more cartridge records were not found")
    return [by_id[cartridge_id] for cartridge_id in cartridge_ids]


@router.post("/auth/login", response_model=LoginResponse, tags=["admin-auth"])
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> LoginResponse:
    user = db.scalar(select(AdminUser).where(func.lower(AdminUser.email) == payload.email.lower()))
    if user is None or not user.is_active or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user.last_login_at = datetime.now(UTC)
    token, expires_in = create_access_token(str(user.id))
    db.commit()
    return LoginResponse(
        access_token=token,
        expires_in=expires_in,
        user=AdminUserRead.model_validate(user),
    )


@router.get("/auth/me", response_model=AdminUserRead, tags=["admin-auth"])
def who_am_i(user: AdminUser = Depends(get_current_admin)) -> AdminUserRead:
    return AdminUserRead.model_validate(user)


@router.get("/firearms", response_model=list[FirearmAdminListItem])
def admin_list_firearms(
    publication_status: str | None = Query(default=None, max_length=24),
    q: str | None = Query(default=None, min_length=1, max_length=120),
    limit: int = Query(default=100, ge=1, le=2500),
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> list[FirearmAdminListItem]:
    statement = select(Firearm).order_by(Firearm.updated_at.desc()).limit(limit)
    if publication_status:
        if publication_status not in {"draft", "under_review", "published", "archived"}:
            raise HTTPException(status_code=422, detail="Unsupported editorial status")
        statement = statement.where(Firearm.publication_status == publication_status)
    if q:
        statement = statement.where(Firearm.name.ilike(f"%{q.strip()}%"))
    records = db.scalars(statement).all()
    return [FirearmAdminListItem.model_validate(item) for item in records]


@router.post("/firearms", response_model=FirearmAdminRead, status_code=201)
def create_firearm(
    payload: FirearmAdminCreate,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_contributor),
) -> FirearmAdminRead:
    designer_records = resolve_firearm_references(
        db,
        category_id=payload.category_id,
        manufacturer_id=payload.manufacturer_id,
        country_id=payload.country_id,
        designer_ids=payload.designer_ids,
    )
    cartridge_records = resolve_cartridge_records(db, payload.cartridge_ids)
    firearm = Firearm(
        **payload.model_dump(exclude={"designer_ids", "cartridge_ids"}),
        publication_status="draft",
    )
    firearm.designers = designer_records
    firearm.cartridges = cartridge_records
    db.add(firearm)
    flush_or_conflict(db)
    record_revision(
        db,
        firearm=firearm,
        actor=actor,
        action="created",
        to_status="draft",
        changes={
            "category_id": firearm.category_id,
            "manufacturer_id": firearm.manufacturer_id,
            "country_id": firearm.country_id,
            "designer_ids": [designer.id for designer in designer_records],
            "cartridge_ids": [cartridge.id for cartridge in cartridge_records],
        },
    )
    commit_or_conflict(db)
    db.refresh(firearm)
    return FirearmAdminRead.model_validate(firearm)


@router.get("/firearms/{firearm_id}", response_model=FirearmAdminDetail)
def admin_get_firearm(
    firearm_id: int,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> FirearmAdminDetail:
    statement = (
        select(Firearm)
        .where(Firearm.id == firearm_id)
        .options(
            joinedload(Firearm.category),
            joinedload(Firearm.country),
            joinedload(Firearm.manufacturer),
            selectinload(Firearm.designers),
            selectinload(Firearm.cartridges).selectinload(Cartridge.sources),
            selectinload(Firearm.variants).selectinload(FirearmVariant.sources),
            selectinload(Firearm.historical_events),
            selectinload(Firearm.assertions).joinedload(SourceAssertion.source),
            selectinload(Firearm.media_assets),
            selectinload(Firearm.revisions),
        )
    )
    firearm = db.scalars(statement).unique().one_or_none()
    if firearm is None:
        raise HTTPException(status_code=404, detail="Firearm record not found")
    return FirearmAdminDetail.model_validate(firearm)


@router.patch("/firearms/{firearm_id}", response_model=FirearmAdminRead)
def update_firearm(
    firearm_id: int,
    payload: FirearmAdminUpdate,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_contributor),
) -> FirearmAdminRead:
    firearm = get_firearm_or_404(db, firearm_id)
    if firearm.publication_status == "published" and actor.role not in {"editor", "admin"}:
        raise HTTPException(status_code=403, detail="Only editors can revise a published entry")
    if firearm.publication_status == "archived" and actor.role not in {"editor", "admin"}:
        raise HTTPException(status_code=403, detail="Only editors can revise an archived entry")

    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        return FirearmAdminRead.model_validate(firearm)

    previous_status = firearm.publication_status
    designer_was_supplied = "designer_ids" in changes
    requested_designer_ids = changes.pop("designer_ids", None)
    cartridge_was_supplied = "cartridge_ids" in changes
    requested_cartridge_ids = changes.pop("cartridge_ids", None)
    resolve_firearm_references(
        db,
        category_id=changes.get("category_id", firearm.category_id),
        manufacturer_id=changes.get("manufacturer_id", firearm.manufacturer_id),
        country_id=changes.get("country_id", firearm.country_id),
    )
    designer_records = None
    if designer_was_supplied:
        designer_records = resolve_firearm_references(
            db,
            category_id=changes.get("category_id", firearm.category_id),
            manufacturer_id=changes.get("manufacturer_id", firearm.manufacturer_id),
            country_id=changes.get("country_id", firearm.country_id),
            designer_ids=requested_designer_ids or [],
        )

    cartridge_records = resolve_cartridge_records(db, requested_cartridge_ids or []) if cartridge_was_supplied else None
    before = {key: getattr(firearm, key) for key in changes}
    audit_changes = {key: {"from": before[key], "to": value} for key, value in changes.items()}
    for key, value in changes.items():
        setattr(firearm, key, value)
    if designer_records is not None:
        before_designer_ids = [designer.id for designer in firearm.designers]
        firearm.designers = designer_records
        audit_changes["designer_ids"] = {
            "from": before_designer_ids,
            "to": [designer.id for designer in designer_records],
        }
    if cartridge_records is not None:
        before_cartridge_ids = [cartridge.id for cartridge in firearm.cartridges]
        firearm.cartridges = cartridge_records
        audit_changes["cartridge_ids"] = {
            "from": before_cartridge_ids,
            "to": [cartridge.id for cartridge in cartridge_records],
        }

    # Any content or relationship change invalidates an earlier review decision.
    if previous_status in {"published", "under_review", "archived"}:
        firearm.publication_status = "draft"
    record_revision(
        db,
        firearm=firearm,
        actor=actor,
        action="updated",
        from_status=previous_status,
        to_status=firearm.publication_status,
        changes=audit_changes,
    )
    commit_or_conflict(db)
    db.refresh(firearm)
    return FirearmAdminRead.model_validate(firearm)


@router.post("/firearms/{firearm_id}/submit-review", response_model=FirearmAdminRead)
def submit_for_review(
    firearm_id: int,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_contributor),
) -> FirearmAdminRead:
    firearm = get_firearm_or_404(db, firearm_id)
    if firearm.publication_status != "draft":
        raise HTTPException(status_code=409, detail="Only draft entries can be submitted for review")
    if not firearm.summary or not (firearm.technical_overview or firearm.historical_background):
        raise HTTPException(
            status_code=422,
            detail="Add a summary and at least one historical or technical overview before review",
        )
    if not firearm.assertions:
        raise HTTPException(status_code=422, detail="Attach at least one source-backed claim before review")
    previous = firearm.publication_status
    firearm.publication_status = "under_review"
    record_revision(
        db, firearm=firearm, actor=actor, action="submitted_for_review",
        from_status=previous, to_status="under_review",
    )
    db.commit()
    db.refresh(firearm)
    return FirearmAdminRead.model_validate(firearm)


@router.post("/firearms/{firearm_id}/publish", response_model=FirearmAdminRead)
def publish_firearm(
    firearm_id: int,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_editor),
) -> FirearmAdminRead:
    firearm = get_firearm_or_404(db, firearm_id)
    if firearm.publication_status != "under_review":
        raise HTTPException(status_code=409, detail="Only entries under review can be published")
    accepted_claims = [
        item for item in firearm.assertions
        if item.verification_status in {"verified", "disputed"}
    ]
    if not accepted_claims:
        raise HTTPException(
            status_code=422,
            detail="At least one claim must be verified or explicitly marked disputed",
        )
    pending_media = [item for item in firearm.media_assets if item.review_status == "pending"]
    if pending_media:
        raise HTTPException(status_code=422, detail="Review or remove pending image-rights records first")
    previous = firearm.publication_status
    firearm.publication_status = "published"
    record_revision(
        db, firearm=firearm, actor=actor, action="published",
        from_status=previous, to_status="published",
    )
    db.commit()
    db.refresh(firearm)
    return FirearmAdminRead.model_validate(firearm)


@router.post("/firearms/{firearm_id}/archive", response_model=FirearmAdminRead)
def archive_firearm(
    firearm_id: int,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_editor),
) -> FirearmAdminRead:
    firearm = get_firearm_or_404(db, firearm_id)
    previous = firearm.publication_status
    if previous == "archived":
        return FirearmAdminRead.model_validate(firearm)
    firearm.publication_status = "archived"
    record_revision(
        db, firearm=firearm, actor=actor, action="archived",
        from_status=previous, to_status="archived",
    )
    db.commit()
    db.refresh(firearm)
    return FirearmAdminRead.model_validate(firearm)


@router.get("/sources", response_model=list[SourceRead])
def admin_list_sources(
    q: str | None = Query(default=None, max_length=160),
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> list[SourceRead]:
    statement = select(Source).order_by(Source.title.asc()).limit(250)
    if q:
        statement = statement.where(Source.title.ilike(f"%{q.strip()}%"))
    return [SourceRead.model_validate(item) for item in db.scalars(statement).all()]


@router.post("/sources", response_model=SourceRead, status_code=201)
def create_source(
    payload: SourceCreate,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> SourceRead:
    data = payload.model_dump()
    if data.get("url") is not None:
        data["url"] = str(data["url"])
    source = Source(**data)
    db.add(source)
    db.commit()
    db.refresh(source)
    return SourceRead.model_validate(source)


@router.post("/firearms/{firearm_id}/assertions", response_model=AssertionRead, status_code=201)
def create_claim(
    firearm_id: int,
    payload: SourceAssertionCreate,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_contributor),
) -> AssertionRead:
    firearm = get_firearm_or_404(db, firearm_id)
    source = db.get(Source, payload.source_id)
    if source is None:
        raise HTTPException(status_code=404, detail="Source record not found")
    assertion = SourceAssertion(
        firearm=firearm,
        source=source,
        **payload.model_dump(exclude={"source_id"}),
        verification_status="unverified",
        confidence="unassessed",
    )
    db.add(assertion)
    flush_or_conflict(db)
    record_revision(
        db, firearm=firearm, actor=actor, action="claim_added",
        changes={"assertion_id": assertion.id, "source_id": source.id},
    )
    db.commit()
    db.refresh(assertion)
    return AssertionRead.model_validate(assertion)


@router.patch("/assertions/{assertion_id}", response_model=AssertionRead)
def review_claim(
    assertion_id: int,
    payload: SourceAssertionReview,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_editor),
) -> AssertionRead:
    assertion = db.get(SourceAssertion, assertion_id)
    if assertion is None:
        raise HTTPException(status_code=404, detail="Source claim not found")
    firearm = assertion.firearm
    previous_publication_status = firearm.publication_status
    if previous_publication_status in {"published", "under_review"}:
        firearm.publication_status = "draft"
    previous = assertion.verification_status
    changes = payload.model_dump(exclude_unset=True)
    for key, value in changes.items():
        setattr(assertion, key, value)
    assertion.reviewed_at = datetime.now(UTC)
    record_revision(
        db,
        firearm=assertion.firearm,
        actor=actor,
        action="claim_reviewed",
        from_status=previous_publication_status if previous_publication_status != firearm.publication_status else None,
        to_status=firearm.publication_status if previous_publication_status != firearm.publication_status else None,
        changes={"assertion_id": assertion.id, "from": previous, "to": assertion.verification_status},
    )
    db.commit()
    db.refresh(assertion)
    return AssertionRead.model_validate(assertion)


@router.post("/firearms/{firearm_id}/media", response_model=MediaAssetRead, status_code=201)
def register_media(
    firearm_id: int,
    payload: MediaAssetCreate,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_contributor),
) -> MediaAssetRead:
    firearm = get_firearm_or_404(db, firearm_id)
    data = payload.model_dump()
    data["asset_url"] = str(data["asset_url"])
    data["source_url"] = str(data["source_url"]) if data.get("source_url") else None
    asset = MediaAsset(firearm=firearm, **data, review_status="pending")
    db.add(asset)
    flush_or_conflict(db)
    record_revision(
        db, firearm=firearm, actor=actor, action="media_registered",
        changes={"media_asset_id": asset.id, "review_status": "pending"},
    )
    db.commit()
    db.refresh(asset)
    return MediaAssetRead.model_validate(asset)


@router.patch("/media/{media_id}", response_model=MediaAssetRead)
def review_media(
    media_id: int,
    payload: MediaAssetReview,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_editor),
) -> MediaAssetRead:
    asset = db.get(MediaAsset, media_id)
    if asset is None:
        raise HTTPException(status_code=404, detail="Media asset not found")
    firearm = asset.firearm
    previous_publication_status = firearm.publication_status
    if previous_publication_status in {"published", "under_review"}:
        firearm.publication_status = "draft"
    if payload.review_status == "approved":
        has_creator_or_rights_holder = bool(asset.creator or asset.rights_holder)
        has_rights_record = bool(asset.license_name and asset.source_url and asset.attribution)
        if not has_creator_or_rights_holder or not has_rights_record:
            raise HTTPException(
                status_code=422,
                detail="To approve media, record a creator or rights holder, license, source URL and attribution",
            )
    previous = asset.review_status
    asset.review_status = payload.review_status
    if payload.usage_notes is not None:
        asset.usage_notes = payload.usage_notes
    record_revision(
        db,
        firearm=asset.firearm,
        actor=actor,
        action="media_reviewed",
        from_status=previous_publication_status if previous_publication_status != firearm.publication_status else None,
        to_status=firearm.publication_status if previous_publication_status != firearm.publication_status else None,
        changes={"media_asset_id": asset.id, "from": previous, "to": asset.review_status},
    )
    db.commit()
    db.refresh(asset)
    return MediaAssetRead.model_validate(asset)


@router.get("/firearms/{firearm_id}/revisions", response_model=list[RevisionRead])
def list_revisions(
    firearm_id: int,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> list[RevisionRead]:
    get_firearm_or_404(db, firearm_id)
    statement = (
        select(EditorialRevision)
        .where(EditorialRevision.firearm_id == firearm_id)
        .order_by(EditorialRevision.created_at.desc())
    )
    return [RevisionRead.model_validate(item) for item in db.scalars(statement).all()]


def invalidate_published_firearms(
    db: Session,
    *,
    firearms: list[Firearm],
    actor: AdminUser,
    action: str,
) -> None:
    """Return affected public records to draft when shared catalogue data changes."""
    for firearm in firearms:
        if firearm.publication_status != "published":
            continue
        previous = firearm.publication_status
        firearm.publication_status = "draft"
        record_revision(
            db,
            firearm=firearm,
            actor=actor,
            action=action,
            from_status=previous,
            to_status="draft",
            changes={"reason": "Linked catalogue data changed; editorial review required"},
        )


def validate_country(db: Session, country_id: int | None) -> None:
    if country_id is not None and db.get(Country, country_id) is None:
        raise HTTPException(status_code=404, detail="Country record not found")


@router.get("/manufacturers", response_model=list[ManufacturerAdminRead])
def admin_list_manufacturers(
    q: str | None = Query(default=None, min_length=1, max_length=160),
    limit: int = Query(default=250, ge=1, le=500),
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> list[ManufacturerAdminRead]:
    statement = select(Manufacturer).order_by(Manufacturer.name.asc()).limit(limit)
    if q:
        statement = statement.where(Manufacturer.name.ilike(f"%{q.strip()}%"))
    return [ManufacturerAdminRead.model_validate(item) for item in db.scalars(statement).all()]


@router.post("/manufacturers", response_model=ManufacturerAdminRead, status_code=201)
def admin_create_manufacturer(
    payload: ManufacturerAdminCreate,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> ManufacturerAdminRead:
    validate_country(db, payload.country_id)
    manufacturer = Manufacturer(**payload.model_dump())
    db.add(manufacturer)
    commit_or_conflict(db, "A manufacturer with that name or slug already exists")
    db.refresh(manufacturer)
    return ManufacturerAdminRead.model_validate(manufacturer)


@router.patch("/manufacturers/{manufacturer_id}", response_model=ManufacturerAdminRead)
def admin_update_manufacturer(
    manufacturer_id: int,
    payload: ManufacturerAdminUpdate,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_editor),
) -> ManufacturerAdminRead:
    manufacturer = db.get(Manufacturer, manufacturer_id)
    if manufacturer is None:
        raise HTTPException(status_code=404, detail="Manufacturer record not found")
    changes = payload.model_dump(exclude_unset=True)
    if "country_id" in changes:
        validate_country(db, changes["country_id"])
    for key, value in changes.items():
        setattr(manufacturer, key, value)
    affected = db.scalars(select(Firearm).where(Firearm.manufacturer_id == manufacturer.id)).all()
    invalidate_published_firearms(db, firearms=affected, actor=actor, action="manufacturer_catalog_changed")
    commit_or_conflict(db, "A manufacturer with that name or slug already exists")
    db.refresh(manufacturer)
    return ManufacturerAdminRead.model_validate(manufacturer)


@router.get("/designers", response_model=list[DesignerAdminRead])
def admin_list_designers(
    q: str | None = Query(default=None, min_length=1, max_length=160),
    limit: int = Query(default=250, ge=1, le=500),
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> list[DesignerAdminRead]:
    statement = select(Designer).order_by(Designer.name.asc()).limit(limit)
    if q:
        statement = statement.where(Designer.name.ilike(f"%{q.strip()}%"))
    return [DesignerAdminRead.model_validate(item) for item in db.scalars(statement).all()]


@router.post("/designers", response_model=DesignerAdminRead, status_code=201)
def admin_create_designer(
    payload: DesignerAdminCreate,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> DesignerAdminRead:
    validate_country(db, payload.country_id)
    designer = Designer(**payload.model_dump())
    db.add(designer)
    commit_or_conflict(db, "A designer with that slug already exists")
    db.refresh(designer)
    return DesignerAdminRead.model_validate(designer)


@router.patch("/designers/{designer_id}", response_model=DesignerAdminRead)
def admin_update_designer(
    designer_id: int,
    payload: DesignerAdminUpdate,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_editor),
) -> DesignerAdminRead:
    designer = db.get(Designer, designer_id)
    if designer is None:
        raise HTTPException(status_code=404, detail="Designer record not found")
    changes = payload.model_dump(exclude_unset=True)
    if "country_id" in changes:
        validate_country(db, changes["country_id"])
    for key, value in changes.items():
        setattr(designer, key, value)
    affected = db.scalars(select(Firearm).where(Firearm.designers.any(id=designer.id))).all()
    invalidate_published_firearms(db, firearms=affected, actor=actor, action="designer_catalog_changed")
    commit_or_conflict(db, "A designer with that slug already exists")
    db.refresh(designer)
    return DesignerAdminRead.model_validate(designer)


@router.get("/cartridges", response_model=list[CartridgeAdminRead])
def admin_list_cartridges(
    q: str | None = Query(default=None, max_length=160),
    limit: int = Query(default=250, ge=1, le=500),
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> list[CartridgeAdminRead]:
    statement = (
        select(Cartridge)
        .options(selectinload(Cartridge.sources))
        .order_by(Cartridge.name.asc())
        .limit(limit)
    )
    if q:
        needle = f"%{q.strip()}%"
        statement = statement.where(Cartridge.name.ilike(needle) | Cartridge.designation.ilike(needle))
    return [CartridgeAdminRead.model_validate(item) for item in db.scalars(statement).unique().all()]


@router.post("/cartridges", response_model=CartridgeAdminRead, status_code=201)
def admin_create_cartridge(
    payload: CartridgeAdminCreate,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> CartridgeAdminRead:
    sources = resolve_source_records(db, payload.source_ids)
    cartridge = Cartridge(**payload.model_dump(exclude={"source_ids"}))
    cartridge.sources = sources
    db.add(cartridge)
    commit_or_conflict(db, "A cartridge with that name already exists")
    statement = select(Cartridge).where(Cartridge.id == cartridge.id).options(selectinload(Cartridge.sources))
    cartridge = db.scalars(statement).unique().one()
    return CartridgeAdminRead.model_validate(cartridge)


@router.patch("/cartridges/{cartridge_id}", response_model=CartridgeAdminRead)
def admin_update_cartridge(
    cartridge_id: int,
    payload: CartridgeAdminUpdate,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_editor),
) -> CartridgeAdminRead:
    statement = select(Cartridge).where(Cartridge.id == cartridge_id).options(selectinload(Cartridge.sources))
    cartridge = db.scalars(statement).unique().one_or_none()
    if cartridge is None:
        raise HTTPException(status_code=404, detail="Cartridge record not found")
    changes = payload.model_dump(exclude_unset=True)
    source_was_supplied = "source_ids" in changes
    source_ids = changes.pop("source_ids", None)
    sources = resolve_source_records(db, source_ids) if source_was_supplied else None
    for key, value in changes.items():
        setattr(cartridge, key, value)
    if sources is not None:
        cartridge.sources = sources
    affected = db.scalars(select(Firearm).where(Firearm.cartridges.any(id=cartridge.id))).all()
    invalidate_published_firearms(db, firearms=affected, actor=actor, action="cartridge_catalog_changed")
    commit_or_conflict(db, "A cartridge with that name already exists")
    db.refresh(cartridge)
    return CartridgeAdminRead.model_validate(cartridge)


@router.get("/firearms/{firearm_id}/variants", response_model=list[VariantAdminRead])
def admin_list_variants(
    firearm_id: int,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> list[VariantAdminRead]:
    get_firearm_or_404(db, firearm_id)
    statement = (
        select(FirearmVariant)
        .where(FirearmVariant.firearm_id == firearm_id)
        .options(selectinload(FirearmVariant.sources))
        .order_by(FirearmVariant.introduction_year.asc().nullslast(), FirearmVariant.name.asc())
    )
    return [VariantAdminRead.model_validate(item) for item in db.scalars(statement).unique().all()]


@router.post("/firearms/{firearm_id}/variants", response_model=VariantAdminRead, status_code=201)
def admin_create_variant(
    firearm_id: int,
    payload: VariantAdminCreate,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_contributor),
) -> VariantAdminRead:
    firearm = get_firearm_or_404(db, firearm_id)
    if firearm.publication_status in {"published", "archived"} and actor.role not in {"editor", "admin"}:
        raise HTTPException(status_code=403, detail="Only editors can revise a published or archived entry")
    sources = resolve_source_records(db, payload.source_ids)
    variant = FirearmVariant(firearm=firearm, **payload.model_dump(exclude={"source_ids"}))
    variant.sources = sources
    db.add(variant)
    if firearm.publication_status in {"published", "under_review"}:
        previous_status = firearm.publication_status
        firearm.publication_status = "draft"
        record_revision(db, firearm=firearm, actor=actor, action="variant_added_requires_review",
            from_status=previous_status, to_status="draft",
            changes={"variant_name": variant.name})
    flush_or_conflict(db, "A variant with that slug already exists for this firearm")
    record_revision(
        db,
        firearm=firearm,
        actor=actor,
        action="variant_added",
        changes={"variant_name": variant.name, "variant_slug": variant.slug, "source_ids": [source.id for source in sources]},
    )
    commit_or_conflict(db, "A variant with that slug already exists for this firearm")
    statement = select(FirearmVariant).where(FirearmVariant.id == variant.id).options(selectinload(FirearmVariant.sources))
    variant = db.scalars(statement).unique().one()
    return VariantAdminRead.model_validate(variant)


@router.patch("/firearms/{firearm_id}/variants/{variant_id}", response_model=VariantAdminRead)
def admin_update_variant(
    firearm_id: int,
    variant_id: int,
    payload: VariantAdminUpdate,
    db: Session = Depends(get_db),
    actor: AdminUser = Depends(require_contributor),
) -> VariantAdminRead:
    firearm = get_firearm_or_404(db, firearm_id)
    if firearm.publication_status in {"published", "archived"} and actor.role not in {"editor", "admin"}:
        raise HTTPException(status_code=403, detail="Only editors can revise a published or archived entry")
    statement = (
        select(FirearmVariant)
        .where(FirearmVariant.id == variant_id, FirearmVariant.firearm_id == firearm_id)
        .options(selectinload(FirearmVariant.sources))
    )
    variant = db.scalars(statement).unique().one_or_none()
    if variant is None:
        raise HTTPException(status_code=404, detail="Variant record not found for this firearm")
    changes = payload.model_dump(exclude_unset=True)
    source_was_supplied = "source_ids" in changes
    source_ids = changes.pop("source_ids", None)
    sources = resolve_source_records(db, source_ids) if source_was_supplied else None
    new_start = changes.get("production_start_year", variant.production_start_year)
    new_end = changes.get("production_end_year", variant.production_end_year)
    if new_start is not None and new_end is not None and new_start > new_end:
        raise HTTPException(status_code=422, detail="Production start year cannot be after production end year")
    before = {key: getattr(variant, key) for key in changes}
    audit = {key: {"from": before[key], "to": value} for key, value in changes.items()}
    for key, value in changes.items():
        setattr(variant, key, value)
    if sources is not None:
        before_sources = [source.id for source in variant.sources]
        variant.sources = sources
        audit["source_ids"] = {"from": before_sources, "to": [source.id for source in sources]}
    previous_status = firearm.publication_status
    if previous_status in {"published", "under_review"}:
        firearm.publication_status = "draft"
    record_revision(db, firearm=firearm, actor=actor, action="variant_updated",
        from_status=previous_status if previous_status != firearm.publication_status else None,
        to_status=firearm.publication_status if previous_status != firearm.publication_status else None,
        changes={"variant_id": variant.id, **audit})
    commit_or_conflict(db, "A variant with that slug already exists for this firearm")
    db.refresh(variant)
    return VariantAdminRead.model_validate(variant)



def resolve_event_firearms(db: Session, firearm_ids: list[int] | None) -> list[Firearm]:
    if firearm_ids is None:
        return []
    if len(firearm_ids) != len(set(firearm_ids)):
        raise HTTPException(status_code=422, detail="Firearm IDs must not contain duplicates")
    if not firearm_ids:
        return []
    records = db.scalars(select(Firearm).where(Firearm.id.in_(firearm_ids))).all()
    by_id = {record.id: record for record in records}
    if len(by_id) != len(firearm_ids):
        raise HTTPException(status_code=404, detail="One or more firearm records were not found")
    return [by_id[item_id] for item_id in firearm_ids]


def validate_event_date(data: dict, existing: HistoricalEvent | None = None) -> None:
    if "date_precision" in data and data["date_precision"] is None:
        raise HTTPException(status_code=422, detail="date_precision cannot be null")
    precision = data.get("date_precision") or (existing.date_precision if existing else "year_only")
    event_date = data.get("event_date", existing.event_date if existing else None)
    year = data.get("year", existing.year if existing else None)
    date_display = data.get("date_display", existing.date_display if existing else None)
    if precision == "exact_day" and event_date is None:
        raise HTTPException(status_code=422, detail="Exact-day events require event_date")
    if precision == "year_only" and year is None:
        raise HTTPException(status_code=422, detail="Year-only events require year")
    if precision in {"approximate", "disputed"} and not date_display:
        raise HTTPException(status_code=422, detail="Approximate or disputed events require date_display")
    if event_date is not None and year is not None and event_date.year != year:
        raise HTTPException(status_code=422, detail="event_date and year must refer to the same year")


@router.get("/historical-events", response_model=list[HistoricalEventAdminRead])
def admin_list_historical_events(
    q: str | None = Query(default=None, max_length=160),
    limit: int = Query(default=250, ge=1, le=500),
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> list[HistoricalEventAdminRead]:
    statement = (
        select(HistoricalEvent)
        .options(selectinload(HistoricalEvent.firearms), selectinload(HistoricalEvent.sources))
        .order_by(HistoricalEvent.year.asc().nullslast(), HistoricalEvent.event_date.asc().nullslast(), HistoricalEvent.title.asc())
        .limit(limit)
    )
    if q:
        statement = statement.where(HistoricalEvent.title.ilike(f"%{q.strip()}%"))
    records = db.scalars(statement).unique().all()
    return [HistoricalEventAdminRead.model_validate(item) for item in records]


@router.post("/historical-events", response_model=HistoricalEventAdminRead, status_code=201)
def admin_create_historical_event(
    payload: HistoricalEventAdminCreate,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> HistoricalEventAdminRead:
    data = payload.model_dump(exclude={"firearm_ids", "source_ids"})
    validate_event_date(data)
    event = HistoricalEvent(**data)
    event.firearms = resolve_event_firearms(db, payload.firearm_ids)
    event.sources = resolve_source_records(db, payload.source_ids)
    db.add(event)
    commit_or_conflict(db, "Could not create historical event")
    statement = (
        select(HistoricalEvent).where(HistoricalEvent.id == event.id)
        .options(selectinload(HistoricalEvent.firearms), selectinload(HistoricalEvent.sources))
    )
    event = db.scalars(statement).unique().one()
    return HistoricalEventAdminRead.model_validate(event)


@router.get("/historical-events/{event_id}", response_model=HistoricalEventAdminRead)
def admin_get_historical_event(
    event_id: int,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_contributor),
) -> HistoricalEventAdminRead:
    statement = (
        select(HistoricalEvent).where(HistoricalEvent.id == event_id)
        .options(selectinload(HistoricalEvent.firearms), selectinload(HistoricalEvent.sources))
    )
    event = db.scalars(statement).unique().one_or_none()
    if event is None:
        raise HTTPException(status_code=404, detail="Historical event not found")
    return HistoricalEventAdminRead.model_validate(event)


@router.patch("/historical-events/{event_id}", response_model=HistoricalEventAdminRead)
def admin_update_historical_event(
    event_id: int,
    payload: HistoricalEventAdminUpdate,
    db: Session = Depends(get_db),
    _: AdminUser = Depends(require_editor),
) -> HistoricalEventAdminRead:
    statement = (
        select(HistoricalEvent).where(HistoricalEvent.id == event_id)
        .options(selectinload(HistoricalEvent.firearms), selectinload(HistoricalEvent.sources))
    )
    event = db.scalars(statement).unique().one_or_none()
    if event is None:
        raise HTTPException(status_code=404, detail="Historical event not found")
    changes = payload.model_dump(exclude_unset=True)
    validate_event_date(changes, event)
    firearm_ids_supplied = "firearm_ids" in changes
    source_ids_supplied = "source_ids" in changes
    firearm_ids = changes.pop("firearm_ids", None)
    source_ids = changes.pop("source_ids", None)
    for key, value in changes.items():
        setattr(event, key, value)
    if firearm_ids_supplied:
        event.firearms = resolve_event_firearms(db, firearm_ids or [])
    if source_ids_supplied:
        event.sources = resolve_source_records(db, source_ids or [])
    commit_or_conflict(db, "Could not update historical event")
    statement = (
        select(HistoricalEvent).where(HistoricalEvent.id == event.id)
        .options(selectinload(HistoricalEvent.firearms), selectinload(HistoricalEvent.sources))
    )
    event = db.scalars(statement).unique().one()
    return HistoricalEventAdminRead.model_validate(event)
