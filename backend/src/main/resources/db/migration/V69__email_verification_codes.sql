-- V69: Email verification codes (docs/NOTIFICATIONS.md §4.1) — same pattern as otp_codes
-- (V3, hashed by V51/V54), separate table since this verifies email, not phone/login identity.

CREATE TABLE email_verification_codes (
    id         BIGSERIAL    PRIMARY KEY,
    email      VARCHAR(255) NOT NULL,
    code       VARCHAR(64)  NOT NULL,
    expires_at TIMESTAMP    NOT NULL,
    attempts   INTEGER      NOT NULL DEFAULT 0,
    used       BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_email_verification_codes_email ON email_verification_codes(email);
