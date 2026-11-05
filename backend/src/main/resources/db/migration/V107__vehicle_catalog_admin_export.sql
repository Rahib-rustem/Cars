-- Admin catalog edits → JSON (scripts/export-admin-catalog-edits.py). The JSON shards are the
-- versioned, complete catalog; the DB is synced from them (resync-catalog-db.py). Admin panel
-- writes land only in the DB, so they are exported back:
--   * source_synced_at on every catalog table: a row whose updated_at is later was edited in the
--     admin panel and not yet exported (models/generations/modifications already have it, V104);
--   * vehicle_catalog_deletions: what the admin deleted, so the export removes it from the JSON
--     and the resync does not quietly insert it again in the meantime.
ALTER TABLE vehicle_makes             ADD COLUMN source_synced_at TIMESTAMP;
ALTER TABLE vehicle_model_groups      ADD COLUMN source_synced_at TIMESTAMP;
ALTER TABLE vehicle_categories        ADD COLUMN source_synced_at TIMESTAMP;
ALTER TABLE vehicle_reference_options ADD COLUMN source_synced_at TIMESTAMP;

CREATE TABLE vehicle_catalog_deletions (
    id               BIGSERIAL PRIMARY KEY,
    entity           VARCHAR(32)  NOT NULL,   -- MAKE, MODEL_GROUP, MODEL, GENERATION, MODIFICATION, CATEGORY, REFERENCE_OPTION
    legacy_source_id VARCHAR(64),             -- the JSON id of the deleted row
    make_legacy_id   VARCHAR(64),             -- where it lived in the JSON
    model_legacy_id  VARCHAR(64),
    option_type      VARCHAR(30),
    name             VARCHAR(200),
    years_label      VARCHAR(60),
    deleted_at       TIMESTAMP    NOT NULL DEFAULT now(),
    exported_at      TIMESTAMP
);
CREATE INDEX idx_vehicle_catalog_deletions_pending ON vehicle_catalog_deletions (exported_at) WHERE exported_at IS NULL;
