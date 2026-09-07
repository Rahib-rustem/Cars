-- The single-stage Avtosalon application form now collects the full (optional) salon
-- profile up front — working hours, logo, cover and the "Əlavə xidmətlər" toggles —
-- so an approved salon is complete without a second editing round. city/address already
-- exist on this table; these are the remaining fields.
ALTER TABLE business_applications
    ADD COLUMN phone             VARCHAR(30),
    ADD COLUMN addresses         JSONB,
    ADD COLUMN email             VARCHAR(255),
    ADD COLUMN working_hours     TEXT,
    ADD COLUMN logo_url          VARCHAR(500),
    ADD COLUMN cover_photo_urls  JSONB,
    ADD COLUMN offers_financing  BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN offers_trade_in   BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN offers_warranty   BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN offers_test_drive BOOLEAN NOT NULL DEFAULT FALSE;
