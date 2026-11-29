from sqlalchemy import select

from app.core.educational_seed import seed_glock19
from app.models.entities import (
    Cartridge,
    Firearm,
    FirearmVariant,
    MediaAsset,
    SourceAssertion,
)


def test_glock19_educational_seed_creates_sourced_draft(db_session):
    firearm = seed_glock19(db_session)

    assert firearm.name == "GLOCK 19"
    assert firearm.slug == "glock-19"
    assert firearm.publication_status == "draft"
    assert firearm.introduction_year == 1988
    assert firearm.category.slug == "pistols"
    assert firearm.country.code == "AUT"
    assert firearm.manufacturer.slug == "glock-gmbh"
    assert [designer.slug for designer in firearm.designers] == ["gaston-glock"]
    assert [cartridge.name for cartridge in firearm.cartridges] == ["9 mm Luger"]

    variants = db_session.scalars(
        select(FirearmVariant).where(FirearmVariant.firearm_id == firearm.id)
    ).all()
    assert {item.slug for item in variants} == {"glock-19-gen5", "glock-19-gen6"}
    assert all(item.sources for item in variants)

    claims = db_session.scalars(
        select(SourceAssertion).where(SourceAssertion.firearm_id == firearm.id)
    ).all()
    assert len(claims) == 5
    assert all(item.verification_status == "unverified" for item in claims)
    assert all(item.source.url for item in claims)

    media = db_session.scalars(
        select(MediaAsset).where(MediaAsset.firearm_id == firearm.id)
    ).all()
    assert len(media) == 19
    assert all(item.review_status == "pending" for item in media)
    assert all(item.creator or item.rights_holder for item in media)
    assert all(item.license_name and item.source_url and item.attribution for item in media)


def test_glock19_seed_is_idempotent_and_preserves_editor_changes(db_session):
    first = seed_glock19(db_session)
    first.summary = "Editorially revised summary."
    db_session.flush()

    second = seed_glock19(db_session)
    db_session.flush()

    assert second.id == first.id
    assert second.summary == "Editorially revised summary."
    assert len(second.variants) == 2
    assert len(second.assertions) == 5
    assert len(second.revisions) == 1
    media = db_session.scalars(
        select(MediaAsset).where(MediaAsset.firearm_id == second.id)
    ).all()
    assert len(media) == 19
