-- K2, second step: the source also repeats id AND name for two generations of one model that
-- differ only in years (BMW 218 "I Restaylinq (F2x)" 2017–2021 coupe/cabrio vs 2019–2024 Gran
-- Coupé; 4 models on 2026-10-23). Identity is (model_id, legacy_source_id, name, years_label).
DROP INDEX uq_vehicle_generations_model_legacy_name;

CREATE UNIQUE INDEX uq_vehicle_generations_model_legacy_name_years
    ON vehicle_generations (model_id, legacy_source_id, COALESCE(name, ''), COALESCE(years_label, ''));
