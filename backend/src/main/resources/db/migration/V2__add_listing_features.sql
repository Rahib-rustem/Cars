-- V2: Listing badges, price intelligence, slugs, dealer enhancements, user flags

-- ─────────────────────────────────────────────
-- CARS: listing condition badges
-- ─────────────────────────────────────────────
ALTER TABLE cars
    ADD COLUMN IF NOT EXISTS is_official        BOOLEAN        NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS has_showroom       BOOLEAN        NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS vin_verified       BOOLEAN        NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS available_by_order BOOLEAN        NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS credit_available   BOOLEAN        NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS credit_rate        DECIMAL(4, 1),
    ADD COLUMN IF NOT EXISTS barter_possible    BOOLEAN        NOT NULL DEFAULT FALSE;

-- CARS: AI price intelligence
ALTER TABLE cars
    ADD COLUMN IF NOT EXISTS price_badge            VARCHAR(30),
    ADD COLUMN IF NOT EXISTS estimated_fair_price   DECIMAL(12, 2),
    ADD COLUMN IF NOT EXISTS price_badge_updated_at TIMESTAMP;

-- CARS: slug + rejection reason
ALTER TABLE cars
    ADD COLUMN IF NOT EXISTS slug             VARCHAR(100),
    ADD COLUMN IF NOT EXISTS rejection_reason VARCHAR(500);

CREATE UNIQUE INDEX IF NOT EXISTS idx_cars_slug ON cars(slug);

-- ─────────────────────────────────────────────
-- DEALERS: enhanced profile fields
-- ─────────────────────────────────────────────
ALTER TABLE dealers
    ADD COLUMN IF NOT EXISTS cover_photo_url   VARCHAR(500),
    ADD COLUMN IF NOT EXISTS whatsapp          VARCHAR(20),
    ADD COLUMN IF NOT EXISTS working_hours     TEXT,
    ADD COLUMN IF NOT EXISTS offers_financing  BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS offers_trade_in   BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS offers_warranty   BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS offers_test_drive BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS slug              VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tier              VARCHAR(20) NOT NULL DEFAULT 'TIER_1',
    ADD COLUMN IF NOT EXISTS verified_at       TIMESTAMP,
    ADD COLUMN IF NOT EXISTS verified_by       BIGINT REFERENCES users(id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_dealers_slug ON dealers(slug);

-- ─────────────────────────────────────────────
-- USERS: phone/email verification flags
-- ─────────────────────────────────────────────
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS disabled       BOOLEAN NOT NULL DEFAULT FALSE;
