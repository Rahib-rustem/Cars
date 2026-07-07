-- V6: AI feature toggles and usage tracking

-- Feature toggles — admin editable without deployment
CREATE TABLE IF NOT EXISTS ai_settings (
    key         VARCHAR(100) PRIMARY KEY,
    value       VARCHAR(500) NOT NULL,
    description TEXT,
    updated_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_by  BIGINT       REFERENCES users(id)
);

-- Default AI settings
INSERT INTO ai_settings (key, value, description) VALUES
    ('ai_search_enabled',           'true',  'Enable AI natural language search (GPT-4o-mini)'),
    ('ai_description_enabled',      'true',  'Enable AI listing description generator'),
    ('ai_moderation_enabled',       'true',  'Enable AI content moderation pipeline'),
    ('ai_price_badge_enabled',      'true',  'Enable AI price badge computation'),
    ('vin_autofill_enabled',        'true',  'Enable VIN auto-fill from NHTSA/VINaudit'),
    ('ai_search_daily_limit_buyer', '20',    'Max AI searches per buyer per day'),
    ('ai_search_daily_limit_dealer','50',    'Max AI searches per dealer per day')
ON CONFLICT (key) DO NOTHING;

-- Usage tracking for paid AI calls
CREATE TABLE IF NOT EXISTS ai_usage_log (
    id          BIGSERIAL    PRIMARY KEY,
    service     VARCHAR(50)  NOT NULL,
    feature     VARCHAR(50)  NOT NULL,
    user_id     BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    tokens_used INTEGER,
    cost_usd    DECIMAL(10, 6),
    success     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_service_date ON ai_usage_log(service, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_date    ON ai_usage_log(user_id, created_at);
