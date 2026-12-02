"""Add historical event date precision and source provenance.

Revision ID: 0006_historical_event_management
Revises: 0005_per_firearm_technical_data
"""
from alembic import op
import sqlalchemy as sa

revision = "0006_historical_event_management"
down_revision = "0005_per_firearm_technical_data"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "historical_events",
        sa.Column("date_precision", sa.String(length=24), nullable=False, server_default="year_only"),
    )
    op.add_column("historical_events", sa.Column("date_display", sa.String(length=120), nullable=True))
    op.add_column("historical_events", sa.Column("editorial_notes", sa.Text(), nullable=True))
    op.create_table(
        "historical_event_sources",
        sa.Column("event_id", sa.Integer(), sa.ForeignKey("historical_events.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("source_id", sa.Integer(), sa.ForeignKey("sources.id", ondelete="RESTRICT"), primary_key=True),
    )


def downgrade() -> None:
    op.drop_table("historical_event_sources")
    op.drop_column("historical_events", "editorial_notes")
    op.drop_column("historical_events", "date_display")
    op.drop_column("historical_events", "date_precision")
