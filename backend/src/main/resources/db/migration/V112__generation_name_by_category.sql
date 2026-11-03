-- Catalog parity with the source's ad-posting form (2026-11-03).
--
-- name_by_category: the source names ONE generation differently depending on the body picked
--   before it — Kia K3 gen 45 is "II (China Market)" as a sedan but "II (BD)" as a 5-door
--   hatchback; Kia Forte gen 32 is "I (China Market)" as a sedan but "I" as a hatchback or coupe.
--   {categoryId: name}, only for bodies whose name differs from name. NULL → name for every body,
--   as before. Sibling of years_label_by_category (V111).
ALTER TABLE vehicle_generations ADD COLUMN name_by_category jsonb;
