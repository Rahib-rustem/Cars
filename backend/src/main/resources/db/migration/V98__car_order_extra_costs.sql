-- By-order listings: the dealer chooses which costs to show buyers ON TOP of the price,
-- instead of the old single "price includes transport and customs" yes/no.
--   customs_shown            — show the server-computed customs estimate as an extra cost
--   transport_cost(_currency) — dealer-entered shipping cost, null = not shown
-- customs_included is kept (read by older mobile builds) but no longer drives the display.
ALTER TABLE cars
    ADD COLUMN customs_shown           BOOLEAN,
    ADD COLUMN transport_cost          NUMERIC(12, 2),
    ADD COLUMN transport_cost_currency VARCHAR(3);

-- Old answer "not included" meant the buyer pays customs on top → show it. "Included" (or no
-- answer) → nothing is added to the price.
UPDATE cars
SET customs_shown = (customs_included = FALSE)
WHERE available_by_order = TRUE;
