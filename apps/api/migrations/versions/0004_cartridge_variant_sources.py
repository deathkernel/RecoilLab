"""Attach research sources directly to cartridge and variant records.

Revision ID: 0004_cartridge_variant_sources
Revises: 0003_remove_admin_email_index
"""
from alembic import op
import sqlalchemy as sa

revision = "0004_cartridge_variant_sources"
down_revision = "0003_remove_admin_email_index"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "cartridge_sources",
        sa.Column("cartridge_id", sa.Integer(), sa.ForeignKey("cartridges.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("source_id", sa.Integer(), sa.ForeignKey("sources.id", ondelete="RESTRICT"), primary_key=True),
    )
    op.create_table(
        "firearm_variant_sources",
        sa.Column("variant_id", sa.Integer(), sa.ForeignKey("firearm_variants.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("source_id", sa.Integer(), sa.ForeignKey("sources.id", ondelete="RESTRICT"), primary_key=True),
    )


def downgrade() -> None:
    op.drop_table("firearm_variant_sources")
    op.drop_table("cartridge_sources")
