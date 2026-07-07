-- Allow private-seller listings (turbo.az style) without a linked dealership.
ALTER TABLE cars ALTER COLUMN dealer_id DROP NOT NULL;

ALTER TABLE cars
    ADD COLUMN owner_id BIGINT REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX idx_cars_owner_id ON cars(owner_id);
