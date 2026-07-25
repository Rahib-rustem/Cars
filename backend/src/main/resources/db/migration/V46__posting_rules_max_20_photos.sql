-- Align posting-rules max photos with product LISTING_MEDIA.maxImages (20).

UPDATE content_pages
SET content_json = REPLACE(
        REPLACE(
            REPLACE(content_json::text,
                '2.2. Maksimum 10 şəkil.',
                '2.2. Maksimum 20 şəkil.'
            ),
            '2.2. Maximum 10 photos.',
            '2.2. Maximum 20 photos.'
        ),
        '2.2. Максимум 10 фото.',
        '2.2. Максимум 20 фото.'
    )::jsonb
WHERE page_id = 'posting-rules'
  AND (
      content_json::text LIKE '%2.2. Maksimum 10%'
      OR content_json::text LIKE '%2.2. Maximum 10%'
      OR content_json::text LIKE '%2.2. Максимум 10%'
  );
