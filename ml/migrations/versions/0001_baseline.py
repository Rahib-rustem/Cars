"""Baseline: the `ml` schema and its conventions.

The schema itself is created by env.py (the version table lives in it). This revision records the
baseline and sets defaults every later table relies on.

Revision ID: 0001
Revises:
Create Date: 2026-12-08
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        "COMMENT ON SCHEMA ml IS "
        "'Avtoline ML service data. Owned by the ML service (Alembic); see docs/ml/DATA_MODEL.md'"
    )


def downgrade() -> None:
    op.execute("COMMENT ON SCHEMA ml IS NULL")
