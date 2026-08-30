-- Salon chip = live commercial dealer + in-stock listing.
-- Physical building (operates_salon) is not a chip gate.
UPDATE cars c
SET has_showroom = true
FROM dealers d
WHERE c.dealer_id = d.id
  AND d.salon_status = 'ACTIVE'
  AND COALESCE(c.available_by_order, false) = false;

UPDATE cars
SET has_showroom = false
WHERE COALESCE(available_by_order, false) = true
   OR dealer_id IS NULL;

UPDATE cars c
SET has_showroom = false
FROM dealers d
WHERE c.dealer_id = d.id
  AND d.salon_status IS DISTINCT FROM 'ACTIVE'
  AND c.has_showroom = true;
