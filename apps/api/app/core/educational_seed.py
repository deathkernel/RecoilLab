"""Idempotent educational example data for RecoilLab.

This creates a source-backed GLOCK 19 draft for editorial preview. It is not
published automatically. Existing editorial changes are preserved on reruns.
"""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import (
    Category,
    Cartridge,
    Country,
    Designer,
    EditorialRevision,
    Firearm,
    FirearmVariant,
    Manufacturer,
    MediaAsset,
    Source,
    SourceAssertion,
)

SOURCES = {
    "history": {
        "source_type": "website",
        "title": "GLOCK History — Commitment to Perfection",
        "author": None,
        "publisher": "GLOCK",
        "published_year": None,
        "url": "https://us.glock.com/en/about/history",
        "isbn_or_identifier": None,
        "notes": "Official company history. Supports company founding and GLOCK platform milestones.",
    },
    "g19": {
        "source_type": "website",
        "title": "G19 — GLOCK Perfection",
        "author": None,
        "publisher": "GLOCK",
        "published_year": None,
        "url": "https://eu.glock.com/en/products/pistols/g19",
        "isbn_or_identifier": None,
        "notes": "Official G19 model page. Supports the current model-family classification and 9 mm Luger designation.",
    },
    "report": {
        "source_type": "journal",
        "title": "The GLOCK Report — SHOT SHOW Issue 1996",
        "author": None,
        "publisher": "GLOCK Sport Shooting Foundation",
        "published_year": 1996,
        "url": "https://www.glockspiel.com/oam/gssf-glock-reports/the-GLOCK-report-1996-Shotshow.pdf",
        "isbn_or_identifier": None,
        "notes": "Contemporaneous GSSF newsletter. Its chronology states that marketing of the GLOCK 19 began in March 1988.",
    },
    "gen6": {
        "source_type": "website",
        "title": "GLOCK Announces the Sixth Generation of GLOCK Pistols",
        "author": None,
        "publisher": "GLOCK, Inc.",
        "published_year": 2025,
        "url": "https://us.glock.com/en/press-release/news-page/gen6-announcement",
        "isbn_or_identifier": None,
        "notes": "Official GLOCK announcement dated December 6, 2025. Names the G19 Gen6 and states its planned January 20, 2026 availability.",
    },
    "g19gen6": {
        "source_type": "website",
        "title": "G19 Gen6 — GLOCK Perfection",
        "author": None,
        "publisher": "GLOCK",
        "published_year": 2026,
        "url": "https://eu.glock.com/en/Products/Pistols/G19-Gen6",
        "isbn_or_identifier": None,
        "notes": "Official current G19 Gen6 model page.",
    },
}


def _get_or_create_source(session: Session, spec: dict) -> Source:
    source = session.scalar(select(Source).where(Source.url == spec["url"]))
    if source is None:
        source = Source(**spec)
        session.add(source)
        session.flush()
    return source


def seed_glock19(session: Session) -> Firearm:
    """Create a researched GLOCK 19 draft once; never overwrite existing edits."""
    country = session.scalar(select(Country).where(Country.code == "AUT"))
    if country is None:
        country = Country(name="Austria", code="AUT")
        session.add(country)
        session.flush()

    category = session.scalar(select(Category).where(Category.slug == "pistols"))
    if category is None:
        category = Category(
            name="Pistols",
            slug="pistols",
            description="Pistol category records.",
        )
        session.add(category)
        session.flush()

    manufacturer = session.scalar(
        select(Manufacturer).where(Manufacturer.slug == "glock-gmbh")
    )
    if manufacturer is None:
        manufacturer = Manufacturer(
            name="GLOCK GmbH",
            slug="glock-gmbh",
            country=country,
            founded_year=1980,
            description="Austrian firearms manufacturer founded by Gaston Glock.",
            historical_background=(
                "GLOCK's official history records the founding of GLOCK GmbH "
                "in Deutsch-Wagram, Austria in 1980."
            ),
            website_url="https://www.glock.com/",
        )
        session.add(manufacturer)
        session.flush()
    elif manufacturer.country_id is None:
        manufacturer.country = country

    designer = session.scalar(
        select(Designer).where(Designer.slug == "gaston-glock")
    )
    if designer is None:
        designer = Designer(
            name="Gaston Glock",
            slug="gaston-glock",
            country_id=country.id,
            biography=(
                "Austrian engineer and founder of GLOCK. The company's official "
                "history identifies him as the inventor of the GLOCK pistol."
            ),
        )
        session.add(designer)
        session.flush()
    elif designer.country_id is None:
        designer.country_id = country.id

    source_records = {
        key: _get_or_create_source(session, spec)
        for key, spec in SOURCES.items()
    }

    cartridge = session.scalar(
        select(Cartridge).where(Cartridge.name == "9 mm Luger")
    )
    if cartridge is None:
        cartridge = Cartridge(
            name="9 mm Luger",
            designation="9×19 mm",
            historical_notes=(
                "The GLOCK G19 is listed by its manufacturer as a 9 mm Luger model. "
                "This catalogue entry records the model association only."
            ),
        )
        session.add(cartridge)
        session.flush()
    if source_records["g19"] not in cartridge.sources:
        cartridge.sources.append(source_records["g19"])

    firearm = session.scalar(
        select(Firearm).where(Firearm.slug == "glock-19")
    )
    created = firearm is None
    if created:
        firearm = Firearm(
            name="GLOCK 19",
            slug="glock-19",
            category=category,
            manufacturer=manufacturer,
            country=country,
            introduction_year=1988,
            operating_mechanism="Semi-automatic",
            action_type="Safe Action",
            publication_status="draft",
            summary=(
                "A compact 9 mm Luger pistol in the GLOCK model family. "
                "The manufacturer's model page identifies the G19 as a compact model."
            ),
            historical_background=(
                "A 1996 GLOCK Sport Shooting Foundation newsletter records that "
                "marketing of the GLOCK 19 began in March 1988. GLOCK's corporate "
                "history traces the company's pistol development to Gaston Glock "
                "and the founding of GLOCK GmbH in Austria in 1980."
            ),
            development_history=(
                "GLOCK's official history identifies the G17 Gen5 and G19 Gen5 "
                "as the starting models for the fifth-generation line in 2017. "
                "GLOCK announced the G19 Gen6 on December 6, 2025 and stated "
                "that Gen6 models would be available from January 20, 2026."
            ),
            technical_overview=(
                "The manufacturer classifies the G19 as a compact model chambered "
                "in 9 mm Luger and identifies its system as Safe Action. This "
                "entry intentionally limits itself to high-level documentary facts."
            ),
        )
        session.add(firearm)
        session.flush()

    if designer not in firearm.designers:
        firearm.designers.append(designer)
    if cartridge not in firearm.cartridges:
        firearm.cartridges.append(cartridge)

    assertions = [
        (
            "GLOCK's official company history states that Gaston Glock founded "
            "GLOCK GmbH in Deutsch-Wagram, Austria in 1980.",
            "history",
            "historical",
        ),
        (
            "A 1996 GLOCK Sport Shooting Foundation newsletter records that "
            "marketing of the GLOCK 19 began in March 1988.",
            "report",
            "date",
        ),
        (
            "GLOCK's official G19 model page classifies the model as compact "
            "and identifies 9 mm Luger as its chambering.",
            "g19",
            "specification",
        ),
        (
            "GLOCK's official history identifies the G17 Gen5 and G19 Gen5 "
            "as the starting models for its Gen5 line in 2017.",
            "history",
            "historical",
        ),
        (
            "GLOCK's December 6, 2025 announcement names the G19 Gen6 and "
            "states a January 20, 2026 availability date.",
            "gen6",
            "date",
        ),
    ]
    existing_claims = {
        item.claim_text
        for item in session.scalars(
            select(SourceAssertion).where(SourceAssertion.firearm_id == firearm.id)
        ).all()
    }
    for claim_text, source_key, claim_type in assertions:
        if claim_text not in existing_claims:
            session.add(
                SourceAssertion(
                    firearm=firearm,
                    source=source_records[source_key],
                    claim_text=claim_text,
                    claim_type=claim_type,
                    confidence="unassessed",
                    verification_status="unverified",
                )
            )

    variants = [
        {
            "name": "GLOCK 19 Gen5",
            "slug": "glock-19-gen5",
            "introduction_year": 2017,
            "description": (
                "The manufacturer's history identifies the G19 Gen5 among the "
                "starting models of the Gen5 line in 2017."
            ),
            "source": source_records["history"],
        },
        {
            "name": "GLOCK 19 Gen6",
            "slug": "glock-19-gen6",
            "introduction_year": 2025,
            "description": (
                "Announced by GLOCK on December 6, 2025. The announcement stated "
                "that Gen6 models would be available from January 20, 2026."
            ),
            "source": source_records["gen6"],
        },
    ]
    for spec in variants:
        variant = session.scalar(
            select(FirearmVariant).where(
                FirearmVariant.firearm_id == firearm.id,
                FirearmVariant.slug == spec["slug"],
            )
        )
        if variant is None:
            variant = FirearmVariant(
                firearm=firearm,
                name=spec["name"],
                slug=spec["slug"],
                introduction_year=spec["introduction_year"],
                description=spec["description"],
            )
            session.add(variant)
            session.flush()
        if spec["source"] not in variant.sources:
            variant.sources.append(spec["source"])

    if created:
        session.add(
            EditorialRevision(
                firearm=firearm,
                action="seeded_draft",
                to_status="draft",
                changes={
                    "seed": "glock-19",
                    "source_count": len(source_records),
                    "variant_slugs": [item["slug"] for item in variants],
                },
            )
        )

    # Openly licensed, generation-labelled photographs from Wikimedia Commons.
    # Added as pending so an editor can complete the existing media-rights review.
    media_specs = [
        {
            "title": "GLOCK 19 Gen4 — flat dark earth",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Glock_19_Generation_4_9mm_Pistol.jpg/1280px-Glock_19_Generation_4_9mm_Pistol.jpg",
            "alt_text": "GLOCK 19 Gen4 in a flat-dark-earth frame, photographed by Arielnyc2006.",
            "creator": "Arielnyc2006",
            "rights_holder": "Arielnyc2006",
            "license_name": "CC0 1.0 Universal",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_Generation_4_9mm_Pistol.jpg",
            "attribution": "Arielnyc2006, Wikimedia Commons; CC0 1.0 Universal. No changes made. https://creativecommons.org/publicdomain/zero/1.0/",
            "usage_notes": "The Commons file page identifies this as a GLOCK 19 Gen4. Community photograph, not an official GLOCK product render.",
        },
        {
            "title": "GLOCK 19 Gen4 — side profile",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Glock_19.JPG/1280px-Glock_19.JPG",
            "alt_text": "Side profile of a GLOCK 19 Gen4, photographed by Martin1998cz.",
            "creator": "Martin1998cz",
            "rights_holder": "Martin1998cz",
            "license_name": "CC BY-SA 3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19.JPG",
            "attribution": "Martin1998cz, Wikimedia Commons; CC BY-SA 3.0. No changes made. https://creativecommons.org/licenses/by-sa/3.0/",
            "usage_notes": "The Commons file page identifies this as a GLOCK 19 Gen4. Community photograph, not an official GLOCK product render.",
        },
    ]
    existing_media_urls = {
        item.asset_url
        for item in session.scalars(
            select(MediaAsset).where(MediaAsset.firearm_id == firearm.id)
        ).all()
    }
    for media_spec in media_specs:
        if media_spec["asset_url"] not in existing_media_urls:
            session.add(
                MediaAsset(
                    firearm=firearm,
                    **media_spec,
                    review_status="pending",
                )
            )

    session.flush()
    return firearm
