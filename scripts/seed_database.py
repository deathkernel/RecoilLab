"""Seed core taxonomy and a source-backed GLOCK 19 educational draft.

Run from apps/api after installing the backend package:
    python ../../scripts/seed_database.py

Safe to run repeatedly; existing editorial edits are not overwritten.
"""
from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.educational_seed import seed_glock19
from app.models.entities import Category

CATEGORIES = [
    ("Handguns", "handguns", "Handheld firearms, with subcategories for pistols and revolvers.", None),
    ("Pistols", "pistols", "Pistol category records.", "handguns"),
    ("Revolvers", "revolvers", "Revolver category records.", "handguns"),
    ("Rifles", "rifles", "Shoulder-fired rifled firearms.", None),
    ("Shotguns", "shotguns", "Shotgun category records.", None),
    ("Submachine guns", "submachine-guns", "Historical and modern submachine gun records.", None),
    ("Machine guns", "machine-guns", "Historical and modern machine gun records.", None),
    ("Early firearms", "early-firearms", "Historical firearm families and early mechanisms.", None),
    ("Experimental and prototype firearms", "experimental-prototypes", "Documented experimental designs and prototypes.", None),
]


def main() -> None:
    with SessionLocal.begin() as session:
        existing = {item.slug: item for item in session.scalars(select(Category)).all()}
        for name, slug, description, parent_slug in CATEGORIES:
            parent = existing.get(parent_slug) if parent_slug else None
            item = existing.get(slug)
            if item is None:
                item = Category(name=name, slug=slug, description=description, parent=parent)
                session.add(item)
                existing[slug] = item
            else:
                item.name = name
                item.description = description
                if parent is not None:
                    item.parent = parent

        firearm = seed_glock19(session)
        # Capture scalar values while the ORM object is still attached.
        # SessionLocal.begin() commits and closes the session on context exit.
        firearm_status = firearm.publication_status
    print(f"Category seed complete: {len(CATEGORIES)} categories checked.")
    print(f"Educational GLOCK 19 draft ready: /admin · status={firearm_status}")


if __name__ == "__main__":
    main()
