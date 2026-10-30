-- Catalog parity with the source's ad-posting form (2026-10-30).
--
-- years_label_by_category: the source labels ONE generation with different years depending on the
--   body picked before it — LADA 4x4 I Restaylinq is "1995 – 2019" as a 3-door but "1991 – 2019" as
--   a 5-door; LADA 2329 I is "1995 – 2019" (one-and-a-half cab) but "1995 – 1997" (single cab).
--   {categoryId: label}, only for bodies whose label differs from years_label. NULL → years_label
--   for every body, as before.
ALTER TABLE vehicle_generations ADD COLUMN years_label_by_category jsonb;
