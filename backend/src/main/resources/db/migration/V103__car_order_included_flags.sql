-- By-order listings, final model (2026-10-18): two independent dealer checkboxes saying what the
-- price already INCLUDES — customs_included and transport_included. The customs estimate is
-- always computed (for customs_origin) and shown to buyers in the price info panel.
-- Retired: customs_shown ("add costs on top" switch) and transport_cost(_currency) (amount input).
UPDATE cars
SET customs_included   = COALESCE(customs_included, FALSE),
    transport_included = COALESCE(transport_included, customs_included, FALSE)
WHERE available_by_order = TRUE;

ALTER TABLE cars
    DROP COLUMN customs_shown,
    DROP COLUMN transport_cost,
    DROP COLUMN transport_cost_currency;
