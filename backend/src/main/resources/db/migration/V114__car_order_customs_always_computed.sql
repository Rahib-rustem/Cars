-- By-order prices are always the delivered-to-Baku price and customs is always computed by the
-- system (2026-11-04) — no dealer "customs included" choice and no separate delivered price any more.
UPDATE cars
SET customs_included = FALSE,
    transport_included = TRUE,
    baku_delivery_price = NULL,
    baku_delivery_price_currency = NULL
WHERE available_by_order = TRUE;
