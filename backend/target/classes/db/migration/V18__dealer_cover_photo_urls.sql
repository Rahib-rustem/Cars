-- Multiple cover photos for salon public header (carousel).
-- cover_photo_url remains the primary/first image for list cards & legacy clients.

ALTER TABLE dealers
    ADD COLUMN IF NOT EXISTS cover_photo_urls JSONB;

UPDATE dealers
SET cover_photo_urls = jsonb_build_array(cover_photo_url)
WHERE cover_photo_url IS NOT NULL
  AND btrim(cover_photo_url) <> ''
  AND (cover_photo_urls IS NULL OR cover_photo_urls = 'null'::jsonb OR cover_photo_urls = '[]'::jsonb);
