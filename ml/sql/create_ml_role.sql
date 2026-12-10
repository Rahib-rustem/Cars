-- Creates the database role the ML service connects with (docs/ml/OPERATIONS.md §5).
-- Run once per environment as the database owner, passing the password as a psql variable
-- (never write it into this file or the shell history):
--
--   read -rs ML_PW && docker exec -i <postgres-container> \
--     psql -U <owner> -d <db> -v ml_password="$ML_PW" -v ON_ERROR_STOP=1 < ml/sql/create_ml_role.sql
--
-- Idempotent: safe to re-run (password is reset to the given value).

SELECT format('CREATE ROLE ml LOGIN PASSWORD %L', :'ml_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ml') \gexec

ALTER ROLE ml WITH LOGIN PASSWORD :'ml_password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
ALTER ROLE ml SET search_path = ml;
ALTER ROLE ml SET statement_timeout = '30s';

-- pgvector for the embeddings store (ML-DATA-08, ADR-0014). Not a trusted extension, so the owner
-- creates it once. Requires the pgvector-enabled image (ml/docker/postgres/Dockerfile); on an image
-- without pgvector this line fails on purpose.
CREATE EXTENSION IF NOT EXISTS vector SCHEMA public;

-- The ML role owns its own schema and nothing else.
CREATE SCHEMA IF NOT EXISTS ml AUTHORIZATION ml;
ALTER SCHEMA ml OWNER TO ml;

-- No access to Spring's tables. Grants on public.ml_outbox_events are added with that table (M1).
REVOKE ALL ON SCHEMA public FROM ml;
GRANT USAGE ON SCHEMA public TO ml;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM ml;
