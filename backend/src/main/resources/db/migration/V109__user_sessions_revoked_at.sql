-- "Log out of all devices" must also end access tokens already handed out, not only the
-- refresh tokens: every access JWT issued at or before this moment is rejected by JwtAuthFilter.
ALTER TABLE users ADD COLUMN sessions_revoked_at TIMESTAMP;
