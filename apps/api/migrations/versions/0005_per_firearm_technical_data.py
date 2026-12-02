"""Add per-firearm technical data, feature notes and dimensions.

Revision ID: 0005_per_firearm_technical_data
Revises: 0004_cartridge_variant_sources
"""
from alembic import op
import sqlalchemy as sa

revision = "0005_per_firearm_technical_data"
down_revision = "0004_cartridge_variant_sources"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "firearms",
        sa.Column("technical_data", sa.JSON(), nullable=False, server_default="[]"),
    )
    op.add_column(
        "firearms",
        sa.Column("technical_features", sa.JSON(), nullable=False, server_default="[]"),
    )
    op.add_column(
        "firearms",
        sa.Column("dimensions", sa.JSON(), nullable=False, server_default="[]"),
    )
    op.add_column("firearms", sa.Column("dimension_diagram_url", sa.String(length=1000), nullable=True))
    op.add_column("firearms", sa.Column("dimension_diagram_alt", sa.String(length=500), nullable=True))


def downgrade() -> None:
    op.drop_column("firearms", "dimension_diagram_alt")
    op.drop_column("firearms", "dimension_diagram_url")
    op.drop_column("firearms", "dimensions")
    op.drop_column("firearms", "technical_features")
    op.drop_column("firearms", "technical_data")
