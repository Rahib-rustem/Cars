-- By-order costs block: shipping (cargo) is now a plain "included in the price" switch, not an
-- amount. transport_cost(_currency) stay for older mobile builds but the web no longer sends them.
ALTER TABLE cars
    ADD COLUMN transport_included BOOLEAN;

-- A dealer who had typed a shipping amount was telling buyers it is NOT in the price.
UPDATE cars SET transport_included = FALSE WHERE customs_shown = TRUE;
