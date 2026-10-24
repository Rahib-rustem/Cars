-- Server-computed snapshot of the State Customs Committee duty calculator for by-order
-- listings. All amounts AZN. Null when not by-order or when the government API was
-- unavailable at save time (the listing still saves; a later recompute fills it in).
ALTER TABLE cars
    ADD COLUMN customs_duty_estimate      NUMERIC(12, 2),
    ADD COLUMN customs_duty_breakdown     JSONB,
    ADD COLUMN customs_duty_usd_course    NUMERIC(8, 4),
    ADD COLUMN customs_duty_calculated_at TIMESTAMP;

-- Lets the recompute pass find by-order listings still missing an estimate without a scan.
CREATE INDEX idx_cars_by_order_missing_customs_duty
    ON cars (id)
    WHERE available_by_order = TRUE AND customs_duty_calculated_at IS NULL;
