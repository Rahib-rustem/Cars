CREATE TABLE dealer_brand_authorizations (
    id BIGSERIAL PRIMARY KEY,
    dealer_id BIGINT NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
    make VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    documents TEXT,
    notes TEXT,
    reviewed_by BIGINT REFERENCES users(id),
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_dealer_brand_authorization UNIQUE (dealer_id, make)
);

CREATE INDEX idx_dealer_brand_authorizations_active
    ON dealer_brand_authorizations (dealer_id, make)
    WHERE status = 'ACTIVE';

UPDATE cars SET is_official = false WHERE is_official = true;
