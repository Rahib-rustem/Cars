ALTER TABLE refresh_tokens
    ADD COLUMN session_id UUID,
    ADD COLUMN client_type VARCHAR(16) NOT NULL DEFAULT 'WEB',
    ADD COLUMN device_id VARCHAR(128),
    ADD COLUMN platform VARCHAR(16),
    ADD COLUMN app_version VARCHAR(32);

UPDATE refresh_tokens
SET session_id = gen_random_uuid()
WHERE session_id IS NULL;

ALTER TABLE refresh_tokens
    ALTER COLUMN session_id SET NOT NULL;

CREATE INDEX idx_refresh_tokens_session_id ON refresh_tokens (session_id);
CREATE INDEX idx_refresh_tokens_user_device ON refresh_tokens (user_id, device_id)
    WHERE device_id IS NOT NULL;

ALTER TABLE refresh_tokens
    ADD CONSTRAINT chk_refresh_tokens_client_type
        CHECK (client_type IN ('WEB', 'MOBILE')),
    ADD CONSTRAINT chk_refresh_tokens_platform
        CHECK (platform IS NULL OR platform IN ('IOS', 'ANDROID'));
