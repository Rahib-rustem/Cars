-- V51 switched otp_codes.code to store a SHA-256 hex hash (64 chars), but the column was left
-- at its original VARCHAR(6) width (sized for the raw 6-digit code) — every OTP send since has
-- failed with "value too long for type character varying(6)", breaking buyer login/signup.
ALTER TABLE otp_codes ALTER COLUMN code TYPE VARCHAR(64);
