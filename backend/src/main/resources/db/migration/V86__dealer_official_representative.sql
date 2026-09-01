-- Official distributor / representative status directly on dealers.
-- When active, in-stock listings for any make are stamped is_official = true.
ALTER TABLE dealers
    ADD COLUMN IF NOT EXISTS official_representative BOOLEAN NOT NULL DEFAULT FALSE;

-- Clean "– İkinci əl" / "- İkinci əl" from company names
UPDATE dealers
SET company_name = TRIM(REPLACE(REPLACE(company_name, '– İkinci əl', ''), '- İkinci əl', ''))
WHERE company_name LIKE '%İkinci əl%';

-- Initialize official distributor status from authorizations or official test accounts
UPDATE dealers d
SET official_representative = TRUE
WHERE EXISTS (
    SELECT 1 FROM dealer_brand_authorizations a
    WHERE a.dealer_id = d.id
      AND a.authorization_type = 'OFFICIAL_REPRESENTATIVE'
      AND a.status = 'ACTIVE'
)
   OR d.company_name ILIKE '%Otokoç%'
   OR d.company_name ILIKE '%Seres%';

-- Official distributors do not show tagline
UPDATE dealers
SET tagline = NULL
WHERE official_representative = TRUE;

-- Sync existing in-stock cars of official dealers
UPDATE cars c
SET is_official = TRUE
FROM dealers d
WHERE c.dealer_id = d.id
  AND d.official_representative = TRUE
  AND d.salon_status = 'ACTIVE'
  AND COALESCE(c.available_by_order, false) = false;

-- Sifarişlə listings are never is_official = true
UPDATE cars
SET is_official = FALSE
WHERE COALESCE(available_by_order, false) = true;

-- Sifarişlə listings default customs_included to true if not specified
UPDATE cars
SET customs_included = TRUE
WHERE COALESCE(available_by_order, false) = true AND customs_included IS NULL;
