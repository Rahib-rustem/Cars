-- Typo-tolerant smart search (make/model), fully local — no external AI/API dependency.
-- pg_trgm's similarity() lets a misspelled query ("byuik") still match the real value
-- ("Buick") via trigram overlap, unlike a plain LIKE/contains match.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_cars_make_trgm ON cars USING gin (make gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_cars_model_trgm ON cars USING gin (model gin_trgm_ops);
