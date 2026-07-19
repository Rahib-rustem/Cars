-- Listing trust, AI moderation audit, billing accounts for AI providers

-- Users: trust for auto-publish after AI APPROVE
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS listing_trust VARCHAR(20) NOT NULL DEFAULT 'UNTRUSTED',
    ADD COLUMN IF NOT EXISTS listing_trust_updated_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS listing_trust_updated_by BIGINT REFERENCES users(id);

ALTER TABLE users
    DROP CONSTRAINT IF EXISTS chk_users_listing_trust;
ALTER TABLE users
    ADD CONSTRAINT chk_users_listing_trust CHECK (listing_trust IN ('UNTRUSTED', 'TRUSTED'));

-- Cars: moderation audit (rejection_reason already exists)
ALTER TABLE cars
    ADD COLUMN IF NOT EXISTS moderation_decision VARCHAR(20),
    ADD COLUMN IF NOT EXISTS moderation_provider VARCHAR(40),
    ADD COLUMN IF NOT EXISTS moderation_confidence DECIMAL(4, 3),
    ADD COLUMN IF NOT EXISTS moderation_checked_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS moderation_raw_json JSONB;

ALTER TABLE cars
    DROP CONSTRAINT IF EXISTS chk_cars_moderation_decision;
ALTER TABLE cars
    ADD CONSTRAINT chk_cars_moderation_decision
        CHECK (moderation_decision IS NULL OR moderation_decision IN ('APPROVE', 'REJECT', 'REVIEW', 'FAILED'));

-- Every moderation stage event
CREATE TABLE IF NOT EXISTS ai_moderation_events (
    id            BIGSERIAL PRIMARY KEY,
    car_id        BIGINT       REFERENCES cars(id) ON DELETE SET NULL,
    user_id       BIGINT       REFERENCES users(id) ON DELETE SET NULL,
    stage         VARCHAR(30)  NOT NULL,
    decision      VARCHAR(20)  NOT NULL,
    provider      VARCHAR(40),
    tokens_in     INTEGER,
    tokens_out    INTEGER,
    cost_usd      DECIMAL(10, 6),
    latency_ms    INTEGER,
    reason_codes  JSONB,
    message       TEXT,
    raw_json      JSONB,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_moderation_events_car ON ai_moderation_events (car_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_moderation_events_created ON ai_moderation_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_moderation_events_stage ON ai_moderation_events (stage, created_at DESC);

-- AI provider billing (admin-editable payment status + portal links)
CREATE TABLE IF NOT EXISTS ai_billing_accounts (
    provider            VARCHAR(40) PRIMARY KEY,
    display_name        VARCHAR(100) NOT NULL,
    status              VARCHAR(20)  NOT NULL DEFAULT 'UNKNOWN',
    last_payment_at     TIMESTAMP,
    next_payment_at     TIMESTAMP,
    billing_portal_url  VARCHAR(500),
    notes               TEXT,
    updated_at          TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_by          BIGINT       REFERENCES users(id),
    CONSTRAINT chk_ai_billing_status CHECK (status IN ('ACTIVE', 'PAST_DUE', 'DISABLED', 'UNKNOWN'))
);

INSERT INTO ai_billing_accounts (provider, display_name, status, billing_portal_url, notes) VALUES
    ('gemini', 'Google Gemini (Flash)', 'UNKNOWN',
     'https://console.cloud.google.com/billing',
     'Primary listing policy + vision moderation'),
    ('openai', 'OpenAI (Moderation + fallback)', 'UNKNOWN',
     'https://platform.openai.com/account/billing',
     'Free Moderation API + GPT-4o-mini fallback')
ON CONFLICT (provider) DO NOTHING;

-- Extra AI settings
INSERT INTO ai_settings (key, value, description) VALUES
    ('gemini_model', 'gemini-2.5-flash', 'Gemini model id for listing moderation'),
    ('ai_monthly_budget_usd', '50', 'Soft monthly AI spend budget (USD)'),
    ('ai_hard_cap_usd', '100', 'Hard monthly AI spend cap (USD) — warn admins'),
    ('moderation_auto_publish_trusted', 'true', 'Auto ACTIVE when AI APPROVE and user is TRUSTED'),
    ('openai_fallback_enabled', 'true', 'Use GPT-4o-mini when Gemini fails')
ON CONFLICT (key) DO NOTHING;

-- Permissions
INSERT INTO admin_permissions (perm_key, description) VALUES
    ('ai.read',   'View AI control panel, usage and moderation events'),
    ('ai.manage', 'Manage AI settings, billing accounts and feature toggles')
ON CONFLICT (perm_key) DO NOTHING;

INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM admin_roles r
CROSS JOIN admin_permissions p
WHERE r.name = 'Super Admin'
  AND p.perm_key IN ('ai.read', 'ai.manage')
ON CONFLICT DO NOTHING;

-- Roles with settings.manage also get AI panel access
INSERT INTO admin_role_permissions (role_id, permission_id)
SELECT DISTINCT rp.role_id, p_ai.id
FROM admin_role_permissions rp
JOIN admin_permissions p_set ON p_set.id = rp.permission_id
    AND p_set.perm_key = 'settings.manage'
JOIN admin_permissions p_ai ON p_ai.perm_key IN ('ai.read', 'ai.manage')
ON CONFLICT DO NOTHING;
