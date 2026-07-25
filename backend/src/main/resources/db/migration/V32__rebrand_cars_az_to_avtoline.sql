-- Published CMS still had legacy "Cars.az" product copy (e.g. posting-rules).
-- Rebrand in live pages + revision history.

UPDATE content_pages
SET content_json = REPLACE(
        REPLACE(
            REPLACE(
                REPLACE(content_json::text, 'support@cars.az', 'support@avtoline.az'),
                'abuse@cars.az', 'abuse@avtoline.az'
            ),
            'dealers@cars.az', 'dealers@avtoline.az'
        ),
        'Cars.az', 'Avtoline'
    )::jsonb
WHERE content_json::text ILIKE '%cars.az%';

UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'cars.az', 'Avtoline')::jsonb
WHERE content_json::text ILIKE '%cars.az%';

UPDATE content_page_revisions
SET content_json = REPLACE(
        REPLACE(
            REPLACE(
                REPLACE(content_json::text, 'support@cars.az', 'support@avtoline.az'),
                'abuse@cars.az', 'abuse@avtoline.az'
            ),
            'dealers@cars.az', 'dealers@avtoline.az'
        ),
        'Cars.az', 'Avtoline'
    )::jsonb
WHERE content_json::text ILIKE '%cars.az%';

UPDATE content_page_revisions
SET content_json = REPLACE(content_json::text, 'cars.az', 'Avtoline')::jsonb
WHERE content_json::text ILIKE '%cars.az%';
