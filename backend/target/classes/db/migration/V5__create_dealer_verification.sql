-- V5: Dealer verification requests and admin limit overrides

CREATE TABLE IF NOT EXISTS dealer_verification_requests (
    id               BIGSERIAL    PRIMARY KEY,
    dealer_id        BIGINT       NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
    status           VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    business_reg_no  VARCHAR(100),
    tax_id           VARCHAR(50),
    showroom_address TEXT,
    documents        JSONB,
    rejection_reason TEXT,
    reviewed_by      BIGINT       REFERENCES users(id),
    reviewed_at      TIMESTAMP,
    created_at       TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dvr_dealer_id ON dealer_verification_requests(dealer_id);
CREATE INDEX IF NOT EXISTS idx_dvr_status    ON dealer_verification_requests(status);

-- Admin can set custom limits per dealer (overrides tier defaults)
CREATE TABLE IF NOT EXISTS dealer_overrides (
    dealer_id           BIGINT  PRIMARY KEY REFERENCES dealers(id) ON DELETE CASCADE,
    max_active_listings INTEGER,
    max_daily_listings  INTEGER,
    ai_search_daily     INTEGER,
    reason              TEXT    NOT NULL,
    set_by              BIGINT  REFERENCES users(id),
    set_at              TIMESTAMP NOT NULL DEFAULT NOW()
);
