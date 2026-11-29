"""Create the normalized RecoilLab encyclopedia schema.

Revision ID: 0001_initial
Revises:
"""
from alembic import op
import sqlalchemy as sa

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def timestamps():
    return [
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    ]


def upgrade() -> None:
    op.create_table(
        "countries",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(160), nullable=False, unique=True),
        sa.Column("code", sa.String(3), unique=True),
        sa.Column("historical_name", sa.String(160)),
        sa.Column("notes", sa.Text()),
        *timestamps(),
    )
    op.create_index("ix_countries_name", "countries", ["name"])

    op.create_table(
        "categories",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False, unique=True),
        sa.Column("slug", sa.String(120), nullable=False, unique=True),
        sa.Column("description", sa.Text()),
        sa.Column("parent_id", sa.Integer(), sa.ForeignKey("categories.id", ondelete="SET NULL")),
        *timestamps(),
    )
    op.create_index("ix_categories_slug", "categories", ["slug"])

    op.create_table(
        "manufacturers",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False, unique=True),
        sa.Column("slug", sa.String(220), nullable=False, unique=True),
        sa.Column("country_id", sa.Integer(), sa.ForeignKey("countries.id", ondelete="SET NULL")),
        sa.Column("founded_year", sa.Integer()),
        sa.Column("dissolved_year", sa.Integer()),
        sa.Column("description", sa.Text()),
        sa.Column("historical_background", sa.Text()),
        sa.Column("website_url", sa.String(500)),
        *timestamps(),
    )
    op.create_index("ix_manufacturers_name", "manufacturers", ["name"])
    op.create_index("ix_manufacturers_slug", "manufacturers", ["slug"])

    op.create_table(
        "designers",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("slug", sa.String(220), nullable=False, unique=True),
        sa.Column("country_id", sa.Integer(), sa.ForeignKey("countries.id", ondelete="SET NULL")),
        sa.Column("birth_year", sa.Integer()),
        sa.Column("death_year", sa.Integer()),
        sa.Column("biography", sa.Text()),
        *timestamps(),
    )
    op.create_index("ix_designers_name", "designers", ["name"])
    op.create_index("ix_designers_slug", "designers", ["slug"])

    op.create_table(
        "cartridges",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(180), nullable=False, unique=True),
        sa.Column("designation", sa.String(120)),
        sa.Column("introduction_year", sa.Integer()),
        sa.Column("historical_notes", sa.Text()),
        *timestamps(),
    )
    op.create_index("ix_cartridges_name", "cartridges", ["name"])

    op.create_table(
        "firearms",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("slug", sa.String(220), nullable=False, unique=True),
        sa.Column("category_id", sa.Integer(), sa.ForeignKey("categories.id", ondelete="SET NULL")),
        sa.Column("manufacturer_id", sa.Integer(), sa.ForeignKey("manufacturers.id", ondelete="SET NULL")),
        sa.Column("country_id", sa.Integer(), sa.ForeignKey("countries.id", ondelete="SET NULL")),
        sa.Column("introduction_year", sa.Integer()),
        sa.Column("production_start_year", sa.Integer()),
        sa.Column("production_end_year", sa.Integer()),
        sa.Column("operating_mechanism", sa.String(120)),
        sa.Column("action_type", sa.String(120)),
        sa.Column("summary", sa.Text()),
        sa.Column("historical_background", sa.Text()),
        sa.Column("development_history", sa.Text()),
        sa.Column("service_history", sa.Text()),
        sa.Column("production_history", sa.Text()),
        sa.Column("publication_status", sa.String(24), nullable=False, server_default="draft"),
        *timestamps(),
    )
    op.create_index("ix_firearms_name", "firearms", ["name"])
    op.create_index("ix_firearms_slug", "firearms", ["slug"])
    op.create_index("ix_firearms_publication_status", "firearms", ["publication_status"])

    op.create_table(
        "firearm_designers",
        sa.Column("firearm_id", sa.Integer(), sa.ForeignKey("firearms.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("designer_id", sa.Integer(), sa.ForeignKey("designers.id", ondelete="CASCADE"), primary_key=True),
    )
    op.create_table(
        "firearm_cartridges",
        sa.Column("firearm_id", sa.Integer(), sa.ForeignKey("firearms.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("cartridge_id", sa.Integer(), sa.ForeignKey("cartridges.id", ondelete="CASCADE"), primary_key=True),
    )

    op.create_table(
        "firearm_variants",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("firearm_id", sa.Integer(), sa.ForeignKey("firearms.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("slug", sa.String(220), nullable=False),
        sa.Column("introduction_year", sa.Integer()),
        sa.Column("production_start_year", sa.Integer()),
        sa.Column("production_end_year", sa.Integer()),
        sa.Column("description", sa.Text()),
        *timestamps(),
        sa.UniqueConstraint("firearm_id", "slug", name="uq_variant_firearm_slug"),
    )

    op.create_table(
        "historical_events",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(240), nullable=False),
        sa.Column("event_date", sa.Date()),
        sa.Column("year", sa.Integer()),
        sa.Column("description", sa.Text()),
        *timestamps(),
    )
    op.create_index("ix_historical_events_title", "historical_events", ["title"])
    op.create_index("ix_historical_events_year", "historical_events", ["year"])
    op.create_table(
        "historical_event_firearms",
        sa.Column("event_id", sa.Integer(), sa.ForeignKey("historical_events.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("firearm_id", sa.Integer(), sa.ForeignKey("firearms.id", ondelete="CASCADE"), primary_key=True),
    )

    op.create_table(
        "sources",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("source_type", sa.String(40), nullable=False),
        sa.Column("title", sa.String(500), nullable=False),
        sa.Column("author", sa.String(240)),
        sa.Column("publisher", sa.String(240)),
        sa.Column("published_year", sa.Integer()),
        sa.Column("url", sa.String(1000)),
        sa.Column("isbn_or_identifier", sa.String(120)),
        sa.Column("accessed_on", sa.Date()),
        sa.Column("notes", sa.Text()),
        *timestamps(),
    )
    op.create_index("ix_sources_source_type", "sources", ["source_type"])

    op.create_table(
        "source_assertions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("firearm_id", sa.Integer(), sa.ForeignKey("firearms.id", ondelete="CASCADE"), nullable=False),
        sa.Column("source_id", sa.Integer(), sa.ForeignKey("sources.id", ondelete="RESTRICT"), nullable=False),
        sa.Column("claim_text", sa.Text(), nullable=False),
        sa.Column("claim_type", sa.String(60), nullable=False, server_default="historical"),
        sa.Column("confidence", sa.String(24), nullable=False, server_default="unassessed"),
        sa.Column("verification_status", sa.String(24), nullable=False, server_default="unverified"),
        sa.Column("page_reference", sa.String(120)),
        sa.Column("section_reference", sa.String(240)),
        sa.Column("reviewer_notes", sa.Text()),
        sa.Column("reviewed_at", sa.DateTime(timezone=True)),
        *timestamps(),
    )

    op.create_table(
        "media_assets",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("firearm_id", sa.Integer(), sa.ForeignKey("firearms.id", ondelete="CASCADE")),
        sa.Column("title", sa.String(240), nullable=False),
        sa.Column("asset_url", sa.String(1000), nullable=False),
        sa.Column("alt_text", sa.String(500)),
        sa.Column("creator", sa.String(240)),
        sa.Column("rights_holder", sa.String(240)),
        sa.Column("license_name", sa.String(160)),
        sa.Column("source_url", sa.String(1000)),
        sa.Column("attribution", sa.Text()),
        sa.Column("usage_notes", sa.Text()),
        sa.Column("review_status", sa.String(24), nullable=False, server_default="pending"),
        *timestamps(),
    )


def downgrade() -> None:
    op.drop_table("media_assets")
    op.drop_table("source_assertions")
    op.drop_index("ix_sources_source_type", table_name="sources")
    op.drop_table("sources")
    op.drop_table("historical_event_firearms")
    op.drop_index("ix_historical_events_year", table_name="historical_events")
    op.drop_index("ix_historical_events_title", table_name="historical_events")
    op.drop_table("historical_events")
    op.drop_table("firearm_variants")
    op.drop_table("firearm_cartridges")
    op.drop_table("firearm_designers")
    op.drop_index("ix_firearms_publication_status", table_name="firearms")
    op.drop_index("ix_firearms_slug", table_name="firearms")
    op.drop_index("ix_firearms_name", table_name="firearms")
    op.drop_table("firearms")
    op.drop_index("ix_cartridges_name", table_name="cartridges")
    op.drop_table("cartridges")
    op.drop_index("ix_designers_slug", table_name="designers")
    op.drop_index("ix_designers_name", table_name="designers")
    op.drop_table("designers")
    op.drop_index("ix_manufacturers_slug", table_name="manufacturers")
    op.drop_index("ix_manufacturers_name", table_name="manufacturers")
    op.drop_table("manufacturers")
    op.drop_index("ix_categories_slug", table_name="categories")
    op.drop_table("categories")
    op.drop_index("ix_countries_name", table_name="countries")
    op.drop_table("countries")
