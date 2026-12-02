"""Remove the redundant non-unique administrator email index.

The email column is already protected by its unique constraint, which creates
an index suitable for lookups. The additional ix_admin_users_email index was
not represented in the SQLAlchemy model and duplicated that index.

Revision ID: 0003_remove_admin_email_index
Revises: 0002_admin_editorial
"""
from alembic import op

revision = "0003_remove_admin_email_index"
down_revision = "0002_admin_editorial"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_index("ix_admin_users_email", table_name="admin_users")


def downgrade() -> None:
    op.create_index("ix_admin_users_email", "admin_users", ["email"], unique=False)
