-- Catalog parity with the source's ad-posting form (2026-10-24, scripts/verify-catalog-formdata-full.py).
--
-- offered_years: the years under which the source's form lists this generation. The source does
--   not filter by production range: picking 2018 for a Palisade lists I (2018–2022) AND the 2022 /
--   2024 restyles. NULL → the production range (year_from..year_to / years_label) is used, as before.
-- vehicle_modifications.offered_years: the years under which the source's form lists this
--   modification (a generation's engines can differ by year). NULL → every year of its generation.
-- seats_options: every seat count the source offers for this modification (Palisade 3.5: 7 or 8).
--   NULL → the single `seats` value, as before. `seats` stays the default (lowest) for listings.
ALTER TABLE vehicle_generations ADD COLUMN offered_years jsonb;
ALTER TABLE vehicle_modifications ADD COLUMN seats_options jsonb;
ALTER TABLE vehicle_modifications ADD COLUMN offered_years jsonb;
