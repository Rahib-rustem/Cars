-- One-time backfill: existing rows still point at the raw S3 bucket URL from before
-- media.avtoline.az (CloudFront) existed. Application code already builds NEW urls under the
-- CDN host (MediaService.publicUrlForKey, MEDIA_CDN_BASE_URL) — this brings EXISTING rows in
-- line so old listings/dealers serve through the CDN too, not just new ones.
--
-- Safe to re-run: only rows still matching the old prefix are touched, so a second run is a
-- no-op. If AWS_S3_BUCKET is ever renamed (e.g. to cars-media-prod), this migration does NOT
-- need to change — it only rewrites the URL *host*, not the object key, and would need a
-- separate follow-up only if the bucket rename actually moves objects to a new physical bucket
-- name that old rows don't already reference.

UPDATE car_media
SET url = REPLACE(url, 'https://cars-media-dev.s3.eu-north-1.amazonaws.com/', 'https://media.avtoline.az/')
WHERE url LIKE 'https://cars-media-dev.s3.eu-north-1.amazonaws.com/%';

UPDATE dealers
SET logo_url = REPLACE(logo_url, 'https://cars-media-dev.s3.eu-north-1.amazonaws.com/', 'https://media.avtoline.az/')
WHERE logo_url LIKE 'https://cars-media-dev.s3.eu-north-1.amazonaws.com/%';

UPDATE dealers
SET cover_photo_url = REPLACE(cover_photo_url, 'https://cars-media-dev.s3.eu-north-1.amazonaws.com/', 'https://media.avtoline.az/')
WHERE cover_photo_url LIKE 'https://cars-media-dev.s3.eu-north-1.amazonaws.com/%';

-- cover_photo_urls is a JSONB array of strings — rewrite element by element, not as raw text,
-- so array structure/escaping stays valid.
UPDATE dealers
SET cover_photo_urls = (
    SELECT jsonb_agg(to_jsonb(REPLACE(elem, 'https://cars-media-dev.s3.eu-north-1.amazonaws.com/', 'https://media.avtoline.az/')))
    FROM jsonb_array_elements_text(cover_photo_urls) AS elem
)
WHERE cover_photo_urls IS NOT NULL
  AND EXISTS (
      SELECT 1 FROM jsonb_array_elements_text(cover_photo_urls) AS e
      WHERE e LIKE 'https://cars-media-dev.s3.eu-north-1.amazonaws.com/%'
  );
