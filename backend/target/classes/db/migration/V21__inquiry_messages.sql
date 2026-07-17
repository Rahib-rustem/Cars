-- Bidirectional inquiry threads: messages table + one thread per (car, buyer)

CREATE TABLE inquiry_messages (
    id          BIGSERIAL PRIMARY KEY,
    inquiry_id  BIGINT       NOT NULL REFERENCES inquiries(id) ON DELETE CASCADE,
    sender      VARCHAR(16)  NOT NULL,
    body        TEXT         NOT NULL,
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_inquiry_messages_sender CHECK (sender IN ('BUYER', 'SELLER'))
);

CREATE INDEX idx_inquiry_messages_inquiry_id ON inquiry_messages(inquiry_id);
CREATE INDEX idx_inquiry_messages_created_at ON inquiry_messages(inquiry_id, created_at);

-- Backfill buyer opening messages
INSERT INTO inquiry_messages (inquiry_id, sender, body, created_at)
SELECT id, 'BUYER', message, COALESCE(created_at, NOW())
FROM inquiries
WHERE message IS NOT NULL AND TRIM(message) <> '';

-- Backfill seller replies (from V20 single-reply columns)
INSERT INTO inquiry_messages (inquiry_id, sender, body, created_at)
SELECT id, 'SELLER', seller_reply, COALESCE(seller_replied_at, created_at, NOW())
FROM inquiries
WHERE seller_reply IS NOT NULL AND TRIM(seller_reply) <> '';

ALTER TABLE inquiries
    ADD COLUMN IF NOT EXISTS last_message_at TIMESTAMP;

ALTER TABLE inquiries
    ADD COLUMN IF NOT EXISTS last_sender VARCHAR(16);

UPDATE inquiries i
SET last_message_at = (
    SELECT MAX(m.created_at) FROM inquiry_messages m WHERE m.inquiry_id = i.id
),
last_sender = (
    SELECT m.sender FROM inquiry_messages m
    WHERE m.inquiry_id = i.id
    ORDER BY m.created_at DESC, m.id DESC
    LIMIT 1
)
WHERE EXISTS (SELECT 1 FROM inquiry_messages m WHERE m.inquiry_id = i.id);

UPDATE inquiries
SET last_message_at = COALESCE(created_at, NOW()),
    last_sender = 'BUYER'
WHERE last_message_at IS NULL;

-- Merge duplicate threads (same car + buyer) into the oldest inquiry
DO $$
DECLARE
    r RECORD;
    keep_id BIGINT;
BEGIN
    FOR r IN
        SELECT car_id, buyer_id
        FROM inquiries
        WHERE buyer_id IS NOT NULL
        GROUP BY car_id, buyer_id
        HAVING COUNT(*) > 1
    LOOP
        SELECT MIN(id) INTO keep_id
        FROM inquiries
        WHERE car_id = r.car_id AND buyer_id = r.buyer_id;

        UPDATE inquiry_messages m
        SET inquiry_id = keep_id
        WHERE m.inquiry_id IN (
            SELECT id FROM inquiries
            WHERE car_id = r.car_id AND buyer_id = r.buyer_id AND id <> keep_id
        );

        DELETE FROM inquiries
        WHERE car_id = r.car_id AND buyer_id = r.buyer_id AND id <> keep_id;

        UPDATE inquiries i
        SET last_message_at = (
            SELECT MAX(m.created_at) FROM inquiry_messages m WHERE m.inquiry_id = i.id
        ),
        last_sender = (
            SELECT m.sender FROM inquiry_messages m
            WHERE m.inquiry_id = i.id
            ORDER BY m.created_at DESC, m.id DESC
            LIMIT 1
        ),
        message = COALESCE(
            (SELECT m.body FROM inquiry_messages m
             WHERE m.inquiry_id = i.id
             ORDER BY m.created_at DESC, m.id DESC
             LIMIT 1),
            i.message
        ),
        read = CASE
            WHEN (SELECT m.sender FROM inquiry_messages m
                  WHERE m.inquiry_id = i.id
                  ORDER BY m.created_at DESC, m.id DESC LIMIT 1) = 'BUYER'
            THEN FALSE
            ELSE TRUE
        END
        WHERE i.id = keep_id;
    END LOOP;
END $$;

-- Unique thread per car + buyer (buyer_id required for uniqueness)
CREATE UNIQUE INDEX IF NOT EXISTS uq_inquiries_car_buyer
    ON inquiries (car_id, buyer_id)
    WHERE buyer_id IS NOT NULL;

ALTER TABLE inquiries
    DROP COLUMN IF EXISTS seller_reply,
    DROP COLUMN IF EXISTS seller_replied_at;
