"""The source draws two marks per photo: keep both boxes (ML-BOOT-04, specs/bootstrap-data.md).

``mark_box`` (one box) becomes ``mark_boxes`` (4 coordinates per mark). No collected data exists yet.

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-10
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLE = "ml.bootstrap_photos"


def upgrade() -> None:
    op.execute(f"ALTER TABLE {TABLE} DROP CONSTRAINT bootstrap_photos_mark_box_check")
    op.execute(f"ALTER TABLE {TABLE} RENAME COLUMN mark_box TO mark_boxes")
    op.execute(
        f"ALTER TABLE {TABLE} ADD CONSTRAINT bootstrap_photos_mark_boxes_check "
        "CHECK (mark_boxes IS NULL OR cardinality(mark_boxes) % 4 = 0)"
    )


def downgrade() -> None:
    op.execute(f"ALTER TABLE {TABLE} DROP CONSTRAINT bootstrap_photos_mark_boxes_check")
    op.execute(f"UPDATE {TABLE} SET mark_boxes = mark_boxes[1:4] WHERE cardinality(mark_boxes) > 4")
    op.execute(f"UPDATE {TABLE} SET mark_boxes = NULL WHERE cardinality(mark_boxes) = 0")
    op.execute(f"ALTER TABLE {TABLE} RENAME COLUMN mark_boxes TO mark_box")
    op.execute(
        f"ALTER TABLE {TABLE} ADD CONSTRAINT bootstrap_photos_mark_box_check "
        "CHECK (mark_box IS NULL OR cardinality(mark_box) = 4)"
    )
