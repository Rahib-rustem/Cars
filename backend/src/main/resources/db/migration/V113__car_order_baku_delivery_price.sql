-- By-order listings: "Bakı təhvili" — the car's price delivered to Baku, before customs. Shown when
-- the price includes customs: the listing price is then the total, and customs = total − this
-- (the "Qiymət nədən ibarətdir" block). Null = the dealer gave no delivered price, nothing shown.
-- When customs is NOT included the listing price itself is the delivered price and this stays null.
ALTER TABLE cars
    ADD COLUMN baku_delivery_price          NUMERIC(14, 2),
    ADD COLUMN baku_delivery_price_currency VARCHAR(3);

-- By-order prices are delivered prices — shipping is always in them, as on the source.
UPDATE cars
SET transport_included = TRUE
WHERE available_by_order = TRUE;
