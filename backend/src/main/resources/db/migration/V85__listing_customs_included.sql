-- By-order listings record whether the asking price includes customs.
-- NULL = not by-order, or a legacy row that never answered.
ALTER TABLE cars
    ADD COLUMN customs_included BOOLEAN NULL;
