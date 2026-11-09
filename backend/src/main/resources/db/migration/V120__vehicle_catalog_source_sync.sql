-- The JSON → DB catalog resync now runs inside the backend on startup (VehicleCatalogStartupResync),
-- so a deployed jar brings its catalog fixes with it. One row per applied JSON version: the
-- fingerprint of data/vehicle-catalog.json + data/vehicle-generations/*.json; a startup whose JSON
-- matches the latest row skips the resync.
CREATE TABLE vehicle_catalog_source_syncs (
    id          BIGSERIAL PRIMARY KEY,
    fingerprint VARCHAR(80) NOT NULL,
    counts      TEXT        NOT NULL,   -- JSON: models/generations/modifications added + corrected, rows left alone
    report      TEXT        NOT NULL,   -- every change and every row left alone, one line each (az)
    applied_at  TIMESTAMP   NOT NULL DEFAULT now()
);
CREATE INDEX idx_vehicle_catalog_source_syncs_applied_at ON vehicle_catalog_source_syncs (applied_at DESC);
