-- Temporary public support inbox until @avtoline.az mail is live.
UPDATE platform_settings
SET value = 'support.avtoline@gmail.com',
    description = 'Main support email (temporary Gmail)'
WHERE key = 'support_email';

-- CMS / revisions that were set to support@avtoline.az
UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'support@avtoline.az', 'support.avtoline@gmail.com')::jsonb
WHERE content_json::text LIKE '%support@avtoline.az%';

UPDATE content_page_revisions
SET content_json = REPLACE(content_json::text, 'support@avtoline.az', 'support.avtoline@gmail.com')::jsonb
WHERE content_json::text LIKE '%support@avtoline.az%';
