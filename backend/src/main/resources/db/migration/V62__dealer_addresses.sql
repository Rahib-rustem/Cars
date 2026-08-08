-- Multiple branch addresses for salons with more than one location.
-- address remains the primary/first location for list cards & legacy clients.

ALTER TABLE dealers
    ADD COLUMN IF NOT EXISTS addresses JSONB;

UPDATE dealers
SET addresses = jsonb_build_array(address)
WHERE address IS NOT NULL
  AND btrim(address) <> ''
  AND (addresses IS NULL OR addresses = 'null'::jsonb OR addresses = '[]'::jsonb);
