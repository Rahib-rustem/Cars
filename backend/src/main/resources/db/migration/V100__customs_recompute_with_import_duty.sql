-- Bug fix (2026-10-18): estimates were requested with commerceType "Free" (car made in and
-- shipped from a free-trade CIS country), which zeroes the import duty — every stored figure was
-- too low. Drop them; the hourly recompute refills them with origin "nonFree" (other countries).
-- Until then the listing shows "calculating…" rather than a wrong number.
UPDATE cars
SET customs_duty_estimate      = NULL,
    customs_duty_breakdown     = NULL,
    customs_duty_usd_course    = NULL,
    customs_duty_calculated_at = NULL
WHERE customs_duty_calculated_at IS NOT NULL;
