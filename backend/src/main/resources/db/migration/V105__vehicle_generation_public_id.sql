-- K2: the source gives one generation id to two different generations of the same model
-- (Kia K4 id 32 = "I (China Market) 2014–2018" and "I 2024–i.z."; Camry id 18 = V40 and XV20).
-- UNIQUE (model_id, legacy_source_id) from V53 kept only the first, so the other generation and
-- its modifications never reached the site (53 cases on 2026-10-21).
--
-- Identity becomes (model_id, legacy_source_id, name). The id the API, listings and the mobile
-- app use is public_id: NULL means "the source id" (every existing row — listings saved before
-- this keep resolving); a second generation sharing a source id gets "<sourceId>-<yearFrom>",
-- stored so it never changes once listings reference it.
ALTER TABLE vehicle_generations ADD COLUMN public_id VARCHAR(80);

ALTER TABLE vehicle_generations DROP CONSTRAINT uq_vehicle_generations_model_legacy;

CREATE UNIQUE INDEX uq_vehicle_generations_model_legacy_name
    ON vehicle_generations (model_id, legacy_source_id, COALESCE(name, ''));

CREATE UNIQUE INDEX uq_vehicle_generations_model_public_id
    ON vehicle_generations (model_id, public_id)
    WHERE public_id IS NOT NULL;
