"""Bootstrap collection: ranked targets and per-model progress (ML-BOOT-02, specs/bootstrap-data.md).

Holds only catalogue ids, counts and timestamps: no URLs, no listing content.

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-10
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # One row per catalogue model with its listing count at the source (target list, spec §4).
    op.execute(
        """
        CREATE TABLE ml.bootstrap_targets (
            make_id      text        NOT NULL,
            model_id     text        NOT NULL,
            ads_count    integer     NOT NULL CHECK (ads_count >= 0),
            counted_at   timestamptz NOT NULL DEFAULT now(),
            PRIMARY KEY (make_id, model_id)
        )
        """
    )
    op.execute("CREATE INDEX ix_bootstrap_targets_rank ON ml.bootstrap_targets (ads_count DESC)")

    # Resume point per model: the collector continues from the next page after a restart.
    op.execute(
        """
        CREATE TABLE ml.bootstrap_progress (
            make_id         text        NOT NULL,
            model_id        text        NOT NULL,
            pages_done      integer     NOT NULL DEFAULT 0 CHECK (pages_done >= 0),
            listings_done   integer     NOT NULL DEFAULT 0 CHECK (listings_done >= 0),
            photos_done     integer     NOT NULL DEFAULT 0 CHECK (photos_done >= 0),
            completed_at    timestamptz,
            updated_at      timestamptz NOT NULL DEFAULT now(),
            PRIMARY KEY (make_id, model_id)
        )
        """
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS ml.bootstrap_progress")
    op.execute("DROP TABLE IF EXISTS ml.bootstrap_targets")
