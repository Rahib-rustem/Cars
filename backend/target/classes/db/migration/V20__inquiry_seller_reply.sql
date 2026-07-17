-- Buyer may send another message only after the seller replies in-app.
ALTER TABLE inquiries
    ADD COLUMN IF NOT EXISTS seller_reply TEXT,
    ADD COLUMN IF NOT EXISTS seller_replied_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_inquiries_car_buyer_created
    ON inquiries (car_id, buyer_id, created_at DESC);
