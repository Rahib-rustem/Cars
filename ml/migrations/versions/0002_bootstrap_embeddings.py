"""Bootstrap training data: photos (metadata only), label references and embeddings.

ADR-0014 / specs/bootstrap-data.md §7. No image bytes, thumbnails or URLs are ever stored here:
only hashes, boxes, labels and embedding vectors.

pgvector is not a trusted extension, so the database owner creates it once
(sql/create_ml_role.sql). This revision only checks that it is there.

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-09
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

EMBEDDING_DIM = 512  # OpenCLIP ViT-B/32 (ML-VIS-03)

VARIANTS = ("base", "masked", "flip", "jitter", "erase", "full_frame")
LABEL_SOURCES = ("zero_shot", "model", "human")


def _in_list(values: Sequence[str]) -> str:
    return ", ".join(f"'{v}'" for v in values)


def upgrade() -> None:
    op.execute(
        """
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN
                RAISE EXCEPTION 'pgvector extension "vector" is missing: the database owner must '
                    'run ml/sql/create_ml_role.sql (CREATE EXTENSION vector) before this migration';
            END IF;
        END
        $$;
        """
    )

    # One row per distinct photo (by content hash). Never holds pixels or addresses.
    op.execute(
        f"""
        CREATE TABLE ml.bootstrap_photos (
            id                uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
            source            text        NOT NULL DEFAULT 'bootstrap' CHECK (source = 'bootstrap'),
            sha256            bytea       NOT NULL UNIQUE CHECK (octet_length(sha256) = 32),
            width             integer     NOT NULL CHECK (width > 0),
            height            integer     NOT NULL CHECK (height > 0),
            vehicle_box       real[]      CHECK (vehicle_box IS NULL OR cardinality(vehicle_box) = 4),
            mark_box          real[]      CHECK (mark_box IS NULL OR cardinality(mark_box) = 4),
            view_label        text,
            view_label_source text        CHECK (view_label_source IN ({_in_list(LABEL_SOURCES)})),
            pipeline_version  text        NOT NULL,
            fetched_at        timestamptz NOT NULL DEFAULT now(),
            CHECK ((view_label IS NULL) = (view_label_source IS NULL))
        )
        """
    )
    op.execute(
        "COMMENT ON TABLE ml.bootstrap_photos IS "
        "'ADR-0014: metadata of local-market photos processed in memory; no pixels, no URLs'"
    )

    # One row per occurrence of a photo in a source listing: resume key + weak labels.
    # The same photo in two listings → one photo row, two refs (BOOT-03).
    op.execute(
        """
        CREATE TABLE ml.bootstrap_photo_refs (
            source_ref_hash   bytea       PRIMARY KEY CHECK (octet_length(source_ref_hash) = 32),
            photo_id          uuid        NOT NULL REFERENCES ml.bootstrap_photos (id) ON DELETE CASCADE,
            make_id           text,
            model_id          text,
            generation_id     text,
            year              smallint    CHECK (year IS NULL OR year BETWEEN 1900 AND 2100),
            body_type         text,
            color             text,
            fuel              text,
            transmission      text,
            catalogue_version text,
            fetched_at        timestamptz NOT NULL DEFAULT now()
        )
        """
    )
    op.execute("CREATE INDEX ix_bootstrap_photo_refs_photo ON ml.bootstrap_photo_refs (photo_id)")
    op.execute(
        "CREATE INDEX ix_bootstrap_photo_refs_make_model "
        "ON ml.bootstrap_photo_refs (make_id, model_id, generation_id)"
    )

    # Embeddings per augmented variant (float16 halfvec: half the space of float32).
    op.execute(
        f"""
        CREATE TABLE ml.bootstrap_embeddings (
            photo_id   uuid        NOT NULL REFERENCES ml.bootstrap_photos (id) ON DELETE CASCADE,
            variant    text        NOT NULL CHECK (variant IN ({_in_list(VARIANTS)})),
            backbone   text        NOT NULL,
            vector     public.halfvec({EMBEDDING_DIM}) NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            PRIMARY KEY (photo_id, variant, backbone)
        )
        """
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS ml.bootstrap_embeddings")
    op.execute("DROP TABLE IF EXISTS ml.bootstrap_photo_refs")
    op.execute("DROP TABLE IF EXISTS ml.bootstrap_photos")
    # The extension is shared and owned by the DB owner: never dropped here.
