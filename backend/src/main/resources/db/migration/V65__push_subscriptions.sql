CREATE TABLE push_subscriptions (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    device_id      VARCHAR(128) NOT NULL,
    platform       VARCHAR(16)  NOT NULL,
    provider_token TEXT         NOT NULL,
    token_hash     VARCHAR(64)  NOT NULL,
    locale         VARCHAR(5)   NOT NULL DEFAULT 'az',
    app_version    VARCHAR(32)  NOT NULL,
    revoked_at     TIMESTAMP    NULL,
    last_seen_at   TIMESTAMP    NOT NULL DEFAULT NOW(),
    created_at     TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMP    NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_push_subscriptions_user_device UNIQUE (user_id, device_id),
    CONSTRAINT chk_push_subscriptions_platform CHECK (platform IN ('IOS', 'ANDROID')),
    CONSTRAINT chk_push_subscriptions_locale CHECK (locale IN ('az', 'en', 'ru'))
);

CREATE INDEX idx_push_subscriptions_user_active
    ON push_subscriptions (user_id) WHERE revoked_at IS NULL;
CREATE INDEX idx_push_subscriptions_token_hash
    ON push_subscriptions (token_hash);
