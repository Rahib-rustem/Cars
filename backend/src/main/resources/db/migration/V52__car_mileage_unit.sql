-- Seller-chosen display unit for mileage (value remains stored as kilometres).
ALTER TABLE cars
    ADD COLUMN IF NOT EXISTS mileage_unit VARCHAR(2) NOT NULL DEFAULT 'km';
