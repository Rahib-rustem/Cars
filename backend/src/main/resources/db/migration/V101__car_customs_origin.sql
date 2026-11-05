-- By-order listings: where the car is made in / shipped from, chosen by the dealer — the
-- government calculator's commerceType (FREE_TRADE zeroes the import duty). Null on rows from
-- before this column: they are computed as OTHER (by-order imports are almost all non-CIS).
ALTER TABLE cars
    ADD COLUMN customs_origin VARCHAR(16);
