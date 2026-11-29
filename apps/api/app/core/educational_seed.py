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
        {
            "title": "GLOCK 19 Gen4 — front view (cropped Commons original)",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/a/a0/Glock_19_Gen_4_front_%28cropped%29.JPG",
            "alt_text": "Front-side view of a GLOCK 19 Gen4, photographed by TacticalGuy.",
            "creator": "TacticalGuy",
            "rights_holder": "TacticalGuy",
            "license_name": "CC BY-SA 4.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_Gen_4_front_(cropped).JPG",
            "attribution": "TacticalGuy, Wikimedia Commons; CC BY-SA 4.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/4.0/",
            "usage_notes": "The Commons file page identifies the photograph as a GLOCK pistol and links it to the GLOCK 19 Gen4 front-view original. The Commons file itself is a crop; this archive uses that file unmodified.",
        },
        {
            "title": "GLOCK 19 Gen4 — rear-side view",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/1/1c/Glock_19_Gen_4_back_%28cropped%29.JPG",
            "alt_text": "Rear-side view of a GLOCK 19 Gen4, photographed by TacticalGuy.",
            "creator": "TacticalGuy",
            "rights_holder": "TacticalGuy",
            "license_name": "CC BY-SA 4.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_Gen_4_back_(cropped).JPG",
            "attribution": "TacticalGuy, Wikimedia Commons; CC BY-SA 4.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/4.0/",
            "usage_notes": "Rear-side photograph of a GLOCK 19 Gen4. The Commons file page links this crop to the full back-view photograph.",
        },
        {
            "title": "GLOCK 19 Gen4 — in-hand reference photograph",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/9/91/Glock_19_Gen_4_in_hand.JPG",
            "alt_text": "GLOCK 19 Gen4 shown in a hand for visual scale, photographed by TacticalGuy.",
            "creator": "TacticalGuy",
            "rights_holder": "TacticalGuy",
            "license_name": "CC BY-SA 4.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_Gen_4_in_hand.JPG",
            "attribution": "TacticalGuy, Wikimedia Commons; CC BY-SA 4.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/4.0/",
            "usage_notes": "Historical/documentary scale photograph; it is not presented as a handling recommendation.",
        },
        {
            "title": "GLOCK 19 Gen4 — angled photograph",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/4/45/Glock_19_Gen_4_photo.JPG",
            "alt_text": "Angled photograph of a GLOCK 19 Gen4, photographed by Martin1998cz.",
            "creator": "Martin1998cz",
            "rights_holder": "Martin1998cz",
            "license_name": "CC BY-SA 3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_Gen_4_photo.JPG",
            "attribution": "Martin1998cz, Wikimedia Commons; CC BY-SA 3.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/3.0/",
            "usage_notes": "Commons identifies this as a GLOCK 19 Gen4. Displayed unmodified.",
        },
        {
            "title": "GLOCK 19 Gen4 — alternate side view",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/4/43/Glock_19_Gen_4_II.JPG",
            "alt_text": "Alternate side view of a GLOCK 19 Gen4, photographed by Martin1998cz.",
            "creator": "Martin1998cz",
            "rights_holder": "Martin1998cz",
            "license_name": "CC BY-SA 3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_Gen_4_II.JPG",
            "attribution": "Martin1998cz, Wikimedia Commons; CC BY-SA 3.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/3.0/",
            "usage_notes": "Commons identifies this as a GLOCK 19 Gen4. Displayed unmodified.",
        },
        {
            "title": "GLOCK 19 Gen4 — dark-background photograph",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/7/7b/Glock_19_Gen_4_pistol_black_background.png",
            "alt_text": "GLOCK 19 Gen4 photographed against a dark background by Martin1998cz.",
            "creator": "Martin1998cz",
            "rights_holder": "Martin1998cz",
            "license_name": "CC BY-SA 3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_Gen_4_pistol_black_background.png",
            "attribution": "Martin1998cz, Wikimedia Commons; CC BY-SA 3.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/3.0/",
            "usage_notes": "Commons identifies this as a GLOCK 19 Gen4. Displayed unmodified.",
        },
        {
            "title": "GLOCK 19 Gen4 — white-background photograph",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/a/a5/Glock_19_Gen_4_white_background.JPG",
            "alt_text": "GLOCK 19 Gen4 photographed against a white background by Martin1998cz.",
            "creator": "Martin1998cz",
            "rights_holder": "Martin1998cz",
            "license_name": "CC BY-SA 3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_Gen_4_white_background.JPG",
            "attribution": "Martin1998cz, Wikimedia Commons; CC BY-SA 3.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/3.0/",
            "usage_notes": "Commons identifies this as a GLOCK 19 Gen4. Displayed unmodified.",
        },
        {
            "title": "GLOCK 19 Gen4 — Austria-marked side view",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/2/28/Glock_19_Generation_4_Austria.JPG",
            "alt_text": "Austria-marked GLOCK 19 Gen4 side view, photographed by Martin1998cz.",
            "creator": "Martin1998cz",
            "rights_holder": "Martin1998cz",
            "license_name": "CC BY-SA 3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_Generation_4_Austria.JPG",
            "attribution": "Martin1998cz, Wikimedia Commons; CC BY-SA 3.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/3.0/",
            "usage_notes": "Commons identifies this as a GLOCK 19 Gen4. Displayed unmodified.",
        },
        {
            "title": "GLOCK 19 — U.S. ATF reference photograph",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/d/d0/Glock_19_%28transparent_background%29.jpg",
            "alt_text": "GLOCK 19 shown in a government reference photograph from the U.S. Bureau of Alcohol, Tobacco, Firearms and Explosives.",
            "creator": "U.S. Bureau of Alcohol, Tobacco, Firearms and Explosives",
            "rights_holder": "United States Government",
            "license_name": "Public domain — U.S. federal government work",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_(transparent_background).jpg",
            "attribution": "U.S. Bureau of Alcohol, Tobacco, Firearms and Explosives, via Wikimedia Commons. U.S. federal government work; public domain. https://commons.wikimedia.org/wiki/File:Glock_19_(transparent_background).jpg",
            "usage_notes": "The Commons file page identifies the source as ATF.gov and states that the image was produced by a U.S. federal employee as part of official duties. No generation is asserted.",
        },
        {
            "title": "GLOCK 19 — left-side reference view",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/3/30/Glock19_LeftSide.PNG",
            "alt_text": "Left-side view of a GLOCK 19, photographed by George William Herbert.",
            "creator": "George William Herbert",
            "rights_holder": "George William Herbert",
            "license_name": "CC BY-SA 2.5",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock19_LeftSide.PNG",
            "attribution": "George William Herbert, Wikimedia Commons; CC BY-SA 2.5. Displayed unmodified. https://creativecommons.org/licenses/by-sa/2.5/",
            "usage_notes": "The Commons file page explicitly identifies this as a left-side image of a GLOCK 19. No generation is asserted.",
        },
        {
            "title": "GLOCK 19 — black-frame archival photograph",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/5/57/G19_blk_grip.jpg",
            "alt_text": "Archival photograph of a GLOCK 19, photographed by JE at English Wikipedia.",
            "creator": "JE at English Wikipedia",
            "rights_holder": "JE at English Wikipedia",
            "license_name": "Public domain — released by the author",
            "source_url": "https://commons.wikimedia.org/wiki/File:G19_blk_grip.jpg",
            "attribution": "JE at English Wikipedia, Wikimedia Commons. Released into the public domain by the author. https://commons.wikimedia.org/wiki/File:G19_blk_grip.jpg",
            "usage_notes": "The Commons file page describes this as a GLOCK 19 pistol and records the author's public-domain dedication. No generation is asserted.",
        },
        {
            "title": "GLOCK 19 Gen3 — public-domain photograph",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/0/09/Glock_19_%289mm%29%2C_Generation_3.jpg",
            "alt_text": "GLOCK 19 Generation 3 photographed by Agazoo.",
            "creator": "Agazoo",
            "rights_holder": "Agazoo",
            "license_name": "Public domain — released by the author",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_(9mm),_Generation_3.jpg",
            "attribution": "Agazoo, Wikimedia Commons. Released into the public domain by the author. https://commons.wikimedia.org/wiki/File:Glock_19_(9mm),_Generation_3.jpg",
            "usage_notes": "The Commons file page explicitly identifies this as a Generation 3 GLOCK 19. Displayed unmodified.",
        },
        {
            "title": "GLOCK 19 — archival photograph by Spike78",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/f/fa/Glock_19_01.jpg",
            "alt_text": "Archival GLOCK 19 photograph by Spike78.",
            "creator": "Spike78",
            "rights_holder": "Spike78",
            "license_name": "CC BY-SA 4.0 (also offered under earlier CC BY-SA versions)",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock_19_01.jpg",
            "attribution": "Spike78, Wikimedia Commons; CC BY-SA 4.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/4.0/",
            "usage_notes": "The Commons file page identifies this as a GLOCK 19 and lists CC BY-SA 4.0 among the reuse licences. No generation is asserted.",
        },
        {
            "title": "GLOCK 19 — archival side view (2006)",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/9/9d/Glock19-1.jpg",
            "alt_text": "Archival side view of a GLOCK 19, photographed by Shotgun in 2006.",
            "creator": "Shotgun",
            "rights_holder": "Shotgun",
            "license_name": "CC BY-SA 3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock19-1.jpg",
            "attribution": "Shotgun, Wikimedia Commons; CC BY-SA 3.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/3.0/",
            "usage_notes": "Archival photograph from 20 August 2006. Commons does not identify the generation, so no generation is asserted.",
        },
        {
            "title": "GLOCK 19 — archival side view, alternate angle (2006)",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/a/a7/Glock19-2.jpg",
            "alt_text": "Alternate archival side view of a GLOCK 19, photographed by Shotgun in 2006.",
            "creator": "Shotgun",
            "rights_holder": "Shotgun",
            "license_name": "CC BY-SA 3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock19-2.jpg",
            "attribution": "Shotgun, Wikimedia Commons; CC BY-SA 3.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/3.0/",
            "usage_notes": "Archival photograph from 20 August 2006. Commons does not identify the generation, so no generation is asserted.",
        },
        {
            "title": "GLOCK 19 — archival opposite-side view (2006)",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/7/7a/Glock19-3.jpg",
            "alt_text": "Opposite-side archival view of a GLOCK 19, photographed by Shotgun in 2006.",
            "creator": "Shotgun",
            "rights_holder": "Shotgun",
            "license_name": "CC BY-SA 3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock19-3.jpg",
            "attribution": "Shotgun, Wikimedia Commons; CC BY-SA 3.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/3.0/",
            "usage_notes": "Archival photograph from 20 August 2006. Commons does not identify the generation, so no generation is asserted.",
        },
        {
            "title": "GLOCK 19 — archival angled view (2006)",
            "asset_url": "https://upload.wikimedia.org/wikipedia/commons/f/f5/Glock19-4.jpg",
            "alt_text": "Angled archival photograph of a GLOCK 19, photographed by Shotgun in 2006.",
            "creator": "Shotgun",
            "rights_holder": "Shotgun",
            "license_name": "CC BY-SA 3.0",
            "source_url": "https://commons.wikimedia.org/wiki/File:Glock19-4.jpg",
            "attribution": "Shotgun, Wikimedia Commons; CC BY-SA 3.0. Displayed unmodified. https://creativecommons.org/licenses/by-sa/3.0/",
            "usage_notes": "Archival photograph from 20 August 2006. Commons does not identify the generation, so no generation is asserted.",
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

    # Seed the model's own reference data only when it is still empty.
    # Other firearm records use the same fields and can store entirely different values.
    if not firearm.technical_data:
        firearm.technical_data = [
            {"label": "Calibre", "value": "9 mm Luger", "group": "General", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"label": "System", "value": "Safe Action®", "group": "General", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"label": "Standard magazine capacity", "value": "15", "unit": "rounds", "group": "General", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"label": "Barrel length", "value": "102", "unit": "mm (4.02 in)", "group": "Dimensions", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"label": "Weight without magazine", "value": "570", "unit": "g (20.11 oz)", "group": "Weight", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"label": "Weight with empty magazine", "value": "640", "unit": "g (22.58 oz)", "group": "Weight", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"label": "Weight with loaded magazine", "value": "825", "unit": "g (29.10 oz)", "group": "Weight", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"label": "Trigger pull", "value": "26", "unit": "N", "group": "Other", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"label": "Optional magazine capacities", "value": "10 / 17 / 24 / 31 / 33", "unit": "rounds", "group": "General", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
        ]

    if not firearm.technical_features:
        firearm.technical_features = [
            {"title": "Ergonomic frame", "description": "The manufacturer describes an updated frame with palm swell, thumb rest and an enlarged beavertail.", "source_title": "GLOCK Gen6 technology", "source_url": "https://eu.glock.com/en/Technology/Gen6"},
            {"title": "RTF6 grip texture", "description": "The manufacturer describes RTF6 as a combination of two textures, with coverage extended onto the thumb-rest area.", "source_title": "GLOCK Gen6 technology", "source_url": "https://eu.glock.com/en/Technology/Gen6"},
            {"title": "Optic-ready system", "description": "The manufacturer's standard-frame Gen6 models are listed with an optic-ready system and three optic plates.", "source_title": "GLOCK Gen6 technology", "source_url": "https://eu.glock.com/en/Technology/Gen6"},
            {"title": "Flat-faced trigger", "description": "The manufacturer lists a flat-faced trigger design while retaining the Safe Action® system.", "source_title": "GLOCK Gen6 technology", "source_url": "https://eu.glock.com/en/Technology/Gen6"},
            {"title": "Ambidextrous slide-stop lever", "description": "GLOCK lists an ambidextrous slide-stop lever as a Gen6 feature.", "source_title": "GLOCK Gen6 technology", "source_url": "https://eu.glock.com/en/Technology/Gen6"},
        ]

    if not firearm.dimensions:
        firearm.dimensions = [
            {"reference": "01", "label": "Overall length", "value": "185", "unit": "mm", "imperial_value": "7.28", "imperial_unit": "in", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"reference": "02", "label": "Slide length", "value": "174", "unit": "mm", "imperial_value": "6.85", "imperial_unit": "in", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"reference": "03", "label": "Overall width", "value": "34.4", "unit": "mm", "imperial_value": "1.35", "imperial_unit": "in", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"reference": "04", "label": "Slide width", "value": "25.5", "unit": "mm", "imperial_value": "1.00", "imperial_unit": "in", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"reference": "05", "label": "Height including magazine", "value": "128", "unit": "mm", "imperial_value": "5.04", "imperial_unit": "in", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"reference": "06", "label": "Sight radius — polymer", "value": "157", "unit": "mm", "imperial_value": "6.18", "imperial_unit": "in", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"reference": "06A", "label": "Sight radius — steel", "value": "156", "unit": "mm", "imperial_value": "6.14", "imperial_unit": "in", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"reference": "06B", "label": "Sight radius — GNS", "value": "155", "unit": "mm", "imperial_value": "6.10", "unit": "mm", "imperial_unit": "in", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
            {"reference": "07", "label": "Trigger distance", "value": "68", "unit": "mm", "imperial_value": "2.68", "imperial_unit": "in", "source_title": "GLOCK G19 Gen6", "source_url": SOURCES["g19"]["url"]},
        ]

    session.flush()
    return firearm
