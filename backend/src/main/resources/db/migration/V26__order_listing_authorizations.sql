ALTER TABLE dealers
    ADD COLUMN business_type VARCHAR(20) NOT NULL DEFAULT 'SHOWROOM';

ALTER TABLE dealer_brand_authorizations
    ADD COLUMN authorization_type VARCHAR(30) NOT NULL DEFAULT 'OFFICIAL_REPRESENTATIVE';

ALTER TABLE dealer_brand_authorizations
    DROP CONSTRAINT uq_dealer_brand_authorization;

ALTER TABLE dealer_brand_authorizations
    ADD CONSTRAINT uq_dealer_brand_authorization_type UNIQUE (dealer_id, make, authorization_type);

CREATE INDEX idx_dealer_brand_authorizations_order
    ON dealer_brand_authorizations (dealer_id, make)
    WHERE status = 'ACTIVE' AND authorization_type = 'ORDER_LISTING';
