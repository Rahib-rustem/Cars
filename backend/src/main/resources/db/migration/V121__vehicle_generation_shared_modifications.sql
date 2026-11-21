-- One source generation id, two generations (K2 twins, split by scripts/recheck-generation-variants.py):
-- the source's form lists some modifications under BOTH variants, each with its own years — Ford
-- Granada id 32 «I» (1972–1977) and «I (US)» (1975–1980) share six engines. A modification row hangs
-- under one generation (legacy_source_id is unique), so the other variant keeps a list of them here:
-- [{"id": "<source modification id>", "offeredYears": [1975, ...]}]. The API shows each under this
-- generation too, with these years. NULL → none (every existing row).
ALTER TABLE vehicle_generations ADD COLUMN shared_modifications jsonb;
