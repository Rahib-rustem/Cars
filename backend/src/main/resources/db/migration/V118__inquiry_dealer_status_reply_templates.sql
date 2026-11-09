-- Dealer inquiry management (2026-11-05): the salon's own pipeline status and private note on each
-- inquiry (never shown to the buyer), and the salon's quick-reply templates.
ALTER TABLE inquiries
    ADD COLUMN dealer_status            VARCHAR(20)   NOT NULL DEFAULT 'NEW',
    ADD COLUMN dealer_note              VARCHAR(2000),
    ADD COLUMN dealer_status_changed_at TIMESTAMP;

-- Threads the seller already answered are past "new".
UPDATE inquiries i SET dealer_status = 'CONTACTED'
WHERE EXISTS (SELECT 1 FROM inquiry_messages m WHERE m.inquiry_id = i.id AND m.sender = 'SELLER');

CREATE INDEX idx_inquiries_dealer_status ON inquiries (dealer_status);

CREATE TABLE dealer_reply_templates (
    id         BIGSERIAL     PRIMARY KEY,
    dealer_id  BIGINT        NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
    title      VARCHAR(60)   NOT NULL,
    body       VARCHAR(1000) NOT NULL,
    sort_order INTEGER       NOT NULL DEFAULT 0,
    created_at TIMESTAMP     NOT NULL DEFAULT now(),
    updated_at TIMESTAMP     NOT NULL DEFAULT now()
);

CREATE INDEX idx_dealer_reply_templates_dealer ON dealer_reply_templates (dealer_id, sort_order);
