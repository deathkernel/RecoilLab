"""Enrich the imported TOZ-57 draft with sourced editorial metadata.

Run from apps/api:
    python scripts/enrich_toz57.py

The script is idempotent. It does not publish the record or mark any claim as
verified. The photograph is registered as a pending external media reference;
it is not downloaded or copied into RecoilLab because reuse permission is not
established by the source page.
"""
from __future__ import annotations

from pathlib import Path
import sys
from datetime import date

API_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(API_ROOT))

from sqlalchemy import func, select  # noqa: E402

from app.core.database import SessionLocal  # noqa: E402
from app.models.entities import (  # noqa: E402
    Category,
    Country,
    Designer,
    Firearm,
    Manufacturer,
    MediaAsset,
    Source,
    SourceAssertion,
)

FIREARM_SLUG = "toz-57"

MAKSIMOV_URL = (
    "https://maksimov.su/oruzie-i-boepripasi/gladkostvolnoe-oruzie/"
    "gladkostvolnoe-oruzie-sssr-i-rossii/38-toz-57-sportivnyy-potomok-toz-34.html"
)
OHOTNIKI_URL = (
    "https://www.ohotniki.ru/editions/oir/article/2017/04/03/"
    "647789-ruzhe-toz57-redkoe-i-metkoe.html"
)
ARTEFACT_URL = (
    "https://ar.culture.ru/ru/subject/"
    "eskiz-hudozhestvennogo-oformleniya-ruzhya-toz-57"
)
MAKSIMOV_IMAGE_URL = "https://maksimov.su/gallery/glad/toz57/1.jpg"  # copyrighted; never republish without permission
TOZ34E_IMAGE_URL = "https://upload.wikimedia.org/wikipedia/commons/6/64/Toz-34e.jpg"
TOZ34E_COMMONS_URL = "https://commons.wikimedia.org/wiki/File:Toz-34e.jpg"
CC_BY_SA_URL = "https://creativecommons.org/licenses/by-sa/4.0/"

SUMMARY = (
    "TOZ-57 is a Soviet family of over-and-under sporting shotguns manufactured "
    "by the Tula Arms Plant. Derived from the TOZ-34, the family was developed "
    "for organised clay-target disciplines and included variants for trap and skeet."
)
HISTORICAL_BACKGROUND = (
    "TOZ-57 was a Soviet sporting-shotgun family produced at the Tula Arms Plant. "
    "Specialist literature describes it as a development of the TOZ-34 and records "
    "a production period from 1978 to 1985. The family included variants intended "
    "for trap and skeet disciplines and was produced in comparatively small series. "
    "A Tula State Arms Museum catalogue also records a 1980 decorative-design "
    "sketch for a TOZ-57 commemorating the 600th anniversary of the Battle of Kulikovo."
)
DEVELOPMENT_HISTORY = (
    "The TOZ-57 family was developed from the TOZ-34 sporting/hunting shotgun. "
    "The specialist accounts describe a reinforced locking arrangement and a "
    "strengthened barrel assembly as principal family-level distinctions. "
    "The range included trap-oriented T variants and skeet-oriented K variants."
)
TECHNICAL_OVERVIEW = (
    "The TOZ-57 is an over-and-under, double-barrel, break-action sporting-shotgun "
    "family. The specialist reference describes 12-gauge variants using 12/70 "
    "chambering. Published variant figures include 675 mm barrels for skeet models "
    "and 750 mm barrels for trap models. Reported mass ranges are 3.3–3.6 kg for "
    "skeet variants and 3.4–3.7 kg for trap variants; figures depend on the variant."
)
PRODUCTION_HISTORY = (
    "The specialist article by Yuri Maksimov records production at the Tula Arms "
    "Plant from 1978 through 1985 and describes the family as a small-series product. "
    "These dates are attributed to that specialist source and should be revisited "
    "if factory records or a primary production ledger becomes available."
)

TECHNICAL_DATA = [
    {
        "label": "Gauge",
        "value": "12",
        "unit": "gauge",
        "group": "General",
        "source_title": "TOZ-57 — Sporting descendant of TOZ-34",
        "source_url": MAKSIMOV_URL,
    },
    {
        "label": "Cartridge chambering",
        "value": "12/70",
        "unit": "",
        "group": "General",
        "source_title": "TOZ-57 — Sporting descendant of TOZ-34",
        "source_url": MAKSIMOV_URL,
    },
    {
        "label": "Barrel length — skeet variants",
        "value": "675",
        "unit": "mm",
        "group": "Dimensions",
        "source_title": "TOZ-57 — Sporting descendant of TOZ-34",
        "source_url": MAKSIMOV_URL,
    },
    {
        "label": "Barrel length — trap variants",
        "value": "750",
        "unit": "mm",
        "group": "Dimensions",
        "source_title": "TOZ-57 — Sporting descendant of TOZ-34",
        "source_url": MAKSIMOV_URL,
    },
    {
        "label": "Mass — skeet variants",
        "value": "3.3–3.6",
        "unit": "kg",
        "group": "Mass",
        "source_title": "TOZ-57 — Sporting descendant of TOZ-34",
        "source_url": MAKSIMOV_URL,
    },
    {
        "label": "Mass — trap variants",
        "value": "3.4–3.7",
        "unit": "kg",
        "group": "Mass",
        "source_title": "TOZ-57 — Sporting descendant of TOZ-34",
        "source_url": MAKSIMOV_URL,
    },
]

TECHNICAL_FEATURES = [
    {
        "title": "Sporting-shotgun family",
        "description": (
            "Specialist sources describe variants intended for organised trap "
            "and skeet disciplines."
        ),
        "source_title": "TOZ-57 — Sporting descendant of TOZ-34",
        "source_url": MAKSIMOV_URL,
    },
    {
        "title": "TOZ-34 design lineage",
        "description": (
            "The TOZ-57 family is described as a development of the TOZ-34, "
            "with a reinforced locking arrangement and barrel assembly."
        ),
        "source_title": "TOZ-57 — Sporting descendant of TOZ-34",
        "source_url": MAKSIMOV_URL,
    },
]

SOURCE_DEFINITIONS = [
    {
        "key": "maksimov",
        "source_type": "website",
        "title": "ТОЗ-57 — Спортивный потомок ТОЗ-34",
        "author": "Юрий Максимов",
        "publisher": "MAKSIMOV.SU",
        "published_year": 2019,
        "url": MAKSIMOV_URL,
        "notes": (
            "Specialist article published on MAKSIMOV.SU on 19 October 2019. "
            "The page notes that the original article appeared in the magazine "
            "Охота, November 2011, issue 11 (159), pages 64–70. Used here for the "
            "family description, production period, sporting variants and published "
            "variant-level dimensions and mass. The site's footer states that "
            "information may be copied only with a source hyperlink; it does not "
            "grant image-reuse rights."
        ),
    },
    {
        "key": "ohotniki",
        "source_type": "journal",
        "title": "Ружье ТОЗ-57: редкое и меткое",
        "author": "Евгений Копейко",
        "publisher": "Охотники.ру / Охота и рыбалка. XXI век",
        "published_year": 2017,
        "url": OHOTNIKI_URL,
        "notes": (
            "Article dated 3 April 2017. Used as a secondary cross-reference for "
            "the TOZ-57 family, its sporting and sporting-hunting variants, and "
            "the TOZ-34 design lineage. Technical claims should be checked against "
            "the variant-specific factory passport where available."
        ),
    },
    {
        "key": "artefact",
        "source_type": "museum",
        "title": "Художественного оформления ружья ТОЗ-57",
        "author": "Лихов А.Ф. (as credited in the catalogue entry)",
        "publisher": "Тульский государственный музей оружия / ARTEFACT",
        "published_year": 1980,
        "url": ARTEFACT_URL,
        "notes": (
            "Museum catalogue entry for a TOZ-57 decorative-design sketch. "
            "The record gives 1980 as the creation date, Tula in the USSR as the "
            "place of creation, and identifies the Tula State Arms Museum collection. "
            "This is an artwork/design record, not a photograph of the shotgun. "
            "Image reproduction rights are not established by the catalogue entry."
        ),
    },
]

CLAIMS = [
    {
        "source_key": "maksimov",
        "claim_type": "production",
        "claim_text": (
            "The TOZ-57 family was manufactured at the Tula Arms Plant from "
            "1978 through 1985, according to the specialist article by Yuri Maksimov."
        ),
        "section_reference": "Что такое ТОЗ-57; ТТХ ружья ТОЗ-57",
    },
    {
        "source_key": "maksimov",
        "claim_type": "historical",
        "claim_text": (
            "The TOZ-57 family was based on the TOZ-34 and included variants "
            "intended for trap and skeet clay-target disciplines."
        ),
        "section_reference": "Что такое ТОЗ-57",
    },
    {
        "source_key": "maksimov",
        "claim_type": "specification",
        "claim_text": (
            "The specialist article reports 12-gauge, 12/70 variants; 675 mm "
            "barrels for skeet models and 750 mm for trap models; and mass ranges "
            "of 3.3–3.6 kg for skeet and 3.4–3.7 kg for trap variants."
        ),
        "section_reference": "ТТХ ружья ТОЗ-57",
    },
    {
        "source_key": "maksimov",
        "claim_type": "historical",
        "claim_text": (
            "The specialist article describes the TOZ-57 as a development of "
            "the TOZ-34 with a reinforced locking arrangement and barrel assembly."
        ),
        "section_reference": "Что такое ТОЗ-57",
    },
    {
        "source_key": "ohotniki",
        "claim_type": "historical",
        "claim_text": (
            "The 2017 article describes the TOZ-57 as a Soviet family of sporting "
            "and sporting-hunting over-and-under shotguns derived from the TOZ-34."
        ),
        "section_reference": "Ружье ТОЗ-57: редкое и меткое",
    },
    {
        "source_key": "artefact",
        "claim_type": "historical",
        "claim_text": (
            "The Tula State Arms Museum catalogue records a TOZ-57 decorative-design "
            "sketch created in Tula, USSR, in 1980 for the 600th anniversary of "
            "the Battle of Kulikovo."
        ),
        "section_reference": "Catalogue metadata and object description",
    },
]


def get_or_create_source(session, definition: dict) -> tuple[Source, bool]:
    source = session.scalar(select(Source).where(Source.url == definition["url"]))
    if source is not None:
        return source, False

    source = Source(
        source_type=definition["source_type"],
        title=definition["title"],
        author=definition["author"],
        publisher=definition["publisher"],
        published_year=definition["published_year"],
        url=definition["url"],
        accessed_on=date.today(),
        notes=definition["notes"],
    )
    session.add(source)
    session.flush()
    return source, True


def ensure_claim(session, firearm: Firearm, source: Source, claim: dict) -> bool:
    existing = session.scalar(
        select(SourceAssertion.id).where(
            SourceAssertion.firearm_id == firearm.id,
            SourceAssertion.source_id == source.id,
            SourceAssertion.claim_text == claim["claim_text"],
        )
    )
    if existing is not None:
        return False

    session.add(
        SourceAssertion(
            firearm=firearm,
            source=source,
            claim_text=claim["claim_text"],
            claim_type=claim["claim_type"],
            confidence="unassessed",
            verification_status="unverified",
            section_reference=claim["section_reference"],
            reviewer_notes=(
                "Added by the TOZ-57 research-enrichment script. Source-backed "
                "candidate claim; independently review before marking verified."
            ),
        )
    )
    session.flush()
    return True


def find_or_create_country(session) -> tuple[Country, bool]:
    country = session.scalar(
        select(Country).where(
            func.lower(Country.name).in_(
                ["soviet union", "ussr", "union of soviet socialist republics"]
            )
        )
    )
    if country is not None:
        return country, False

    country = Country(
        name="Soviet Union",
        historical_name="USSR",
        notes=(
            "Historical country entity. Do not substitute the modern Russian "
            "Federation for the model's Soviet-era country of origin."
        ),
    )
    session.add(country)
    session.flush()
    return country, True


def find_or_create_manufacturer(session, country: Country) -> tuple[Manufacturer, bool]:
    manufacturer = session.scalar(
        select(Manufacturer).where(
            func.lower(Manufacturer.name).in_(
                [
                    "tula arms plant",
                    "tula arms factory",
                    "tulskiy oruzheiny zavod",
                ]
            )
        )
    )
    if manufacturer is not None:
        if manufacturer.country_id is None:
            manufacturer.country = country
        return manufacturer, False

    base_slug = "tula-arms-plant"
    slug = base_slug
    if session.scalar(select(Manufacturer.id).where(Manufacturer.slug == slug)) is not None:
        slug = "tula-arms-plant-toz"

    manufacturer = Manufacturer(
        name="Tula Arms Plant",
        slug=slug,
        country=country,
        description="Arms manufacturer based in Tula, historically operating in the USSR.",
        historical_background=(
            "The TOZ-57 specialist reference identifies the Tula Arms Plant as "
            "the manufacturer of the TOZ-57 family."
        ),
    )
    session.add(manufacturer)
    session.flush()
    return manufacturer, True


def enrich() -> dict[str, int | str]:
    counts: dict[str, int | str] = {
        "sources_created": 0,
        "claims_created": 0,
        "fields_updated": 0,
        "media_registered": 0,
        "designer_links_removed": 0,
    }

    with SessionLocal.begin() as session:
        firearm = session.scalar(select(Firearm).where(Firearm.slug == FIREARM_SLUG))
        if firearm is None:
            raise RuntimeError(
                "TOZ-57 draft was not found. This script will not create a second firearm record."
            )

        # Enrichment may be rerun while the record is in editorial review.
        # Never edit a published/archived record, and never change its status.
        if firearm.publication_status not in {"draft", "under_review"}:
            raise RuntimeError(
                f"TOZ-57 is {firearm.publication_status!r}; only draft or under-review "
                "records can be enriched by this script."
            )

        country, country_created = find_or_create_country(session)
        manufacturer, manufacturer_created = find_or_create_manufacturer(session, country)

        if firearm.category_id is None:
            category = session.scalar(select(Category).where(Category.slug == "shotguns"))
            if category is not None:
                firearm.category = category
                counts["fields_updated"] += 1

        if firearm.manufacturer_id is None:
            firearm.manufacturer = manufacturer
            counts["fields_updated"] += 1
        if firearm.country_id is None:
            firearm.country = country
            counts["fields_updated"] += 1
        if firearm.introduction_year is None:
            firearm.introduction_year = 1978
            counts["fields_updated"] += 1
        if firearm.production_start_year is None:
            firearm.production_start_year = 1978
            counts["fields_updated"] += 1
        if firearm.production_end_year is None:
            firearm.production_end_year = 1985
            counts["fields_updated"] += 1
        if not firearm.operating_mechanism:
            firearm.operating_mechanism = "Break-action"
            counts["fields_updated"] += 1
        if not firearm.action_type:
            firearm.action_type = "Over-and-under, double-barrel"
            counts["fields_updated"] += 1

        # Replace only the generic Wikidata stub; preserve any richer editor text.
        generic_summaries = {
            "type of double barreled shotgun",
            "type of double-barreled shotgun",
            "double barreled shotgun",
            "double-barreled shotgun",
        }
        if not firearm.summary or firearm.summary.strip().casefold() in generic_summaries:
            firearm.summary = SUMMARY
            counts["fields_updated"] += 1

        for field_name, content in (
            ("historical_background", HISTORICAL_BACKGROUND),
            ("development_history", DEVELOPMENT_HISTORY),
            ("technical_overview", TECHNICAL_OVERVIEW),
            ("production_history", PRODUCTION_HISTORY),
        ):
            if not getattr(firearm, field_name):
                setattr(firearm, field_name, content)
                counts["fields_updated"] += 1

        if not firearm.technical_data:
            firearm.technical_data = TECHNICAL_DATA
            counts["fields_updated"] += 1
        if not firearm.technical_features:
            firearm.technical_features = TECHNICAL_FEATURES
            counts["fields_updated"] += 1

        # The screenshot showed Gaston Glock as a possible designer selection.
        # Remove that link only if it is actually assigned to this Soviet model.
        unrelated_designer = session.scalar(
            select(Designer).where(func.lower(Designer.name) == "gaston glock")
        )
        if unrelated_designer is not None and unrelated_designer in firearm.designers:
            firearm.designers.remove(unrelated_designer)
            counts["designer_links_removed"] += 1

        sources: dict[str, Source] = {}
        for definition in SOURCE_DEFINITIONS:
            source, created = get_or_create_source(session, definition)
            sources[definition["key"]] = source
            if created:
                counts["sources_created"] += 1

        for claim in CLAIMS:
            if ensure_claim(
                session,
                firearm,
                sources[claim["source_key"]],
                claim,
            ):
                counts["claims_created"] += 1

        # Attach the available CC BY-SA 4.0 image as a RELATED-MODEL reference.
        # Commons identifies this image as the TOZ-34E, not the TOZ-57. The
        # public profile UI must keep related-model references out of the hero.
        # The image stays hosted at Wikimedia Commons; no copyrighted MAKSIMOV
        # photograph is copied or republished.
        existing_media = session.scalar(
            select(MediaAsset)
            .where(
                MediaAsset.firearm_id == firearm.id,
                MediaAsset.asset_url.in_([MAKSIMOV_IMAGE_URL, TOZ34E_IMAGE_URL]),
            )
            .order_by(MediaAsset.id.asc())
        )
        media_values = {
            "title": "Related model reference: TOZ-34E (predecessor; not TOZ-57)",
            "asset_url": TOZ34E_IMAGE_URL,
            "alt_text": (
                "TOZ-34E Soviet shotgun, shown as a related predecessor reference. "
                "This is not a photograph of the TOZ-57."
            ),
            "creator": "Aka sektor; current crop by Трифонов Андрей",
            "rights_holder": "Aka sektor (Wikimedia Commons contributor)",
            "license_name": "CC BY-SA 4.0",
            "source_url": TOZ34E_COMMONS_URL,
            "attribution": (
                "Aka sektor, TOZ-34E image (current crop by Трифонов Андрей), "
                "via Wikimedia Commons; CC BY-SA 4.0; unmodified in RecoilLab. "
                f"Licence: {CC_BY_SA_URL}"
            ),
            "usage_notes": (
                "Related-model reference only: the Commons file depicts the TOZ-34E, "
                "not the TOZ-57. Do not use as the TOZ-57 primary photograph. "
                "Image remains hosted by Wikimedia Commons and is displayed unmodified. "
                "Credit: Aka sektor; current crop by Трифонов Андрей. "
                f"Licence: CC BY-SA 4.0 ({CC_BY_SA_URL})."
            ),
            "review_status": "approved",
        }
        if existing_media is None:
            session.add(MediaAsset(firearm=firearm, **media_values))
            counts["media_registered"] += 1
        else:
            for key, value in media_values.items():
                setattr(existing_media, key, value)
            counts["media_replaced"] = 1

        counts["country_created"] = int(country_created)
        counts["manufacturer_created"] = int(manufacturer_created)
        counts["firearm_id"] = firearm.id
        counts["publication_status"] = firearm.publication_status

    return counts


def main() -> int:
    try:
        results = enrich()
    except Exception as exc:
        print(f"TOZ-57 enrichment failed: {exc}", file=sys.stderr)
        return 1

    print("TOZ-57 enrichment complete.")
    for key, value in results.items():
        print(f"{key}: {value}")
    print("Publication status was not changed.")
    print("New claims remain UNVERIFIED; related-model image is licensed CC BY-SA 4.0.")
    print("The TOZ-34E image is labelled as a predecessor reference, not as a TOZ-57 photograph.")
    print("The image remains hosted on Wikimedia Commons; no local image file was copied.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
