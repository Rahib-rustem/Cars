-- Invalidate plaintext OTP / reset tokens after hash-at-rest rollout.
-- Existing unused rows cannot be verified once the app stores SHA-256 hashes only.
DELETE FROM otp_codes WHERE used = false;
UPDATE password_reset_tokens SET used = true WHERE used = false;
