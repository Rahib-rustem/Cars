-- K1 (JSON → DB resync, scripts/resync-catalog-db.py): when the source-synced catalog last wrote
-- a row. A row whose updated_at is later than this (or, never synced, later than created_at) was
-- hand-edited in the admin catalog, and the resync must leave it alone and report it instead.
ALTER TABLE vehicle_models        ADD COLUMN source_synced_at TIMESTAMP;
ALTER TABLE vehicle_generations   ADD COLUMN source_synced_at TIMESTAMP;
ALTER TABLE vehicle_modifications ADD COLUMN source_synced_at TIMESTAMP;
