-- No branded abuse@ inbox yet — route abuse reports to temporary Gmail support.
UPDATE platform_settings
SET value = 'support.avtoline@gmail.com',
    description = 'Abuse/report email (temporary Gmail until abuse@avtoline.az exists)'
WHERE key = 'abuse_email';

UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'abuse@avtoline.az', 'support.avtoline@gmail.com')::jsonb
WHERE content_json::text LIKE '%abuse@avtoline.az%';

UPDATE content_page_revisions
SET content_json = REPLACE(content_json::text, 'abuse@avtoline.az', 'support.avtoline@gmail.com')::jsonb
WHERE content_json::text LIKE '%abuse@avtoline.az%';
