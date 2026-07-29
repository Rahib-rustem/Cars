-- DB-backed vehicle catalog (make -> model -> generation -> modification), replacing the
-- classpath JSON catalog for admin-managed data. legacy_source_id preserves the original
-- scrape IDs so existing car listings' generationId/modificationId strings keep resolving.

CREATE TABLE vehicle_categories (
    id               BIGSERIAL PRIMARY KEY,
    legacy_source_id VARCHAR(64) UNIQUE,
    name             VARCHAR(150) NOT NULL,
    icon_url         VARCHAR(500),
    created_at       TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_vehicle_categories_name ON vehicle_categories (name);

CREATE TABLE vehicle_reference_options (
    id               BIGSERIAL PRIMARY KEY,
    legacy_source_id VARCHAR(64),
    option_type      VARCHAR(30)  NOT NULL,
    name             VARCHAR(150) NOT NULL,
    hex              VARCHAR(10),
    dependent_fields JSONB,
    sort_order       INTEGER      NOT NULL DEFAULT 0,
    created_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_vehicle_reference_options_type CHECK (option_type IN
        ('TRANSMISSION', 'GEAR', 'MARKET', 'EXTRA', 'SEAT_OPTION', 'FUEL_TYPE', 'COLOR')),
    CONSTRAINT uq_vehicle_reference_options_type_legacy UNIQUE (option_type, legacy_source_id)
);
CREATE INDEX idx_vehicle_reference_options_type ON vehicle_reference_options (option_type);

CREATE TABLE vehicle_makes (
    id               BIGSERIAL PRIMARY KEY,
    legacy_source_id VARCHAR(64) UNIQUE,
    name             VARCHAR(150) NOT NULL,
    slug             VARCHAR(180),
    logo_url         VARCHAR(500),
    ad_count         INTEGER      NOT NULL DEFAULT 0,
    popular          BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order       INTEGER      NOT NULL DEFAULT 0,
    created_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP    NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_vehicle_makes_name ON vehicle_makes (name);

CREATE TABLE vehicle_model_groups (
    id               BIGSERIAL PRIMARY KEY,
    legacy_source_id VARCHAR(64) UNIQUE,
    make_id          BIGINT       NOT NULL REFERENCES vehicle_makes (id) ON DELETE CASCADE,
    name             VARCHAR(150) NOT NULL,
    created_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP    NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_vehicle_model_groups_make_id ON vehicle_model_groups (make_id);

CREATE TABLE vehicle_models (
    id               BIGSERIAL PRIMARY KEY,
    legacy_source_id VARCHAR(64) UNIQUE,
    make_id          BIGINT       NOT NULL REFERENCES vehicle_makes (id) ON DELETE CASCADE,
    model_group_id   BIGINT REFERENCES vehicle_model_groups (id) ON DELETE SET NULL,
    name             VARCHAR(150) NOT NULL,
    created_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP    NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_vehicle_models_make_id ON vehicle_models (make_id);
CREATE INDEX idx_vehicle_models_model_group_id ON vehicle_models (model_group_id);
CREATE INDEX idx_vehicle_models_name ON vehicle_models (name);

-- legacy_source_id is only unique WITHIN a model — the source scrape reuses small ordinal
-- ids ("32" = "generation I") across thousands of unrelated models, so identity here is the
-- (model_id, legacy_source_id) pair, not legacy_source_id alone.
CREATE TABLE vehicle_generations (
    id               BIGSERIAL PRIMARY KEY,
    legacy_source_id VARCHAR(64),
    model_id         BIGINT NOT NULL REFERENCES vehicle_models (id) ON DELETE CASCADE,
    name             VARCHAR(150),
    years_label      VARCHAR(60),
    year_from        INTEGER,
    year_to          INTEGER,
    photo_url        VARCHAR(500),
    thumbnail_url    VARCHAR(500),
    created_at       TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_vehicle_generations_model_legacy UNIQUE (model_id, legacy_source_id)
);
CREATE INDEX idx_vehicle_generations_model_id ON vehicle_generations (model_id);

CREATE TABLE vehicle_modifications (
    id                     BIGSERIAL PRIMARY KEY,
    legacy_source_id       VARCHAR(64) UNIQUE,
    generation_id          BIGINT NOT NULL REFERENCES vehicle_generations (id) ON DELETE CASCADE,
    category_id            BIGINT REFERENCES vehicle_categories (id) ON DELETE SET NULL,
    option_name            VARCHAR(150),
    -- source scrape denormalizes the generation name onto each modification, and it can drift
    -- from the generation's own (later-enriched) name — e.g. "I" vs "I (X3)". Preserved verbatim
    -- so public responses stay byte-identical to the pre-migration JSON output.
    generation_name_snapshot VARCHAR(150),
    fuel_type_option_id    BIGINT REFERENCES vehicle_reference_options (id) ON DELETE SET NULL,
    gear_option_id         BIGINT REFERENCES vehicle_reference_options (id) ON DELETE SET NULL,
    transmission_option_id BIGINT REFERENCES vehicle_reference_options (id) ON DELETE SET NULL,
    -- source scrape data has occasional outliers (e.g. 128.0) — widened beyond realistic engine sizes to tolerate them
    engine_capacity_liters NUMERIC(6, 2),
    engine_volume_cc       INTEGER,
    power_hp               INTEGER,
    seats                  INTEGER,
    doors                  INTEGER,
    photo_url              VARCHAR(500),
    thumbnail_url          VARCHAR(500),
    created_at             TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_vehicle_modifications_generation_id ON vehicle_modifications (generation_id);
CREATE INDEX idx_vehicle_modifications_category_id ON vehicle_modifications (category_id);

-- Admin permissions
INSERT INTO admin_permissions (perm_key, description) VALUES
    ('vehicle_catalog.read', 'View vehicle catalog (makes, models, generations, modifications)'),
    ('vehicle_catalog.create', 'Create vehicle catalog entries'),
    ('vehicle_catalog.update', 'Edit vehicle catalog entries'),
    ('vehicle_catalog.delete', 'Delete vehicle catalog entries')
ON CONFLICT (perm_key) DO NOTHING;

INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM admin_roles r
CROSS JOIN admin_permissions p
WHERE r.name = 'Super Admin'
  AND p.perm_key IN ('vehicle_catalog.read', 'vehicle_catalog.create', 'vehicle_catalog.update', 'vehicle_catalog.delete')
ON CONFLICT DO NOTHING;
