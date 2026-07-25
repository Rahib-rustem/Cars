-- Contact page: remove response-time SLA note (solo support inbox).
UPDATE content_pages
SET content_json = jsonb_set(content_json, '{responseNote}', '""'::jsonb)
WHERE page_id = 'contact'
  AND content_json ? 'responseNote';

UPDATE content_page_revisions r
SET content_json = jsonb_set(r.content_json, '{responseNote}', '""'::jsonb)
FROM content_pages p
WHERE r.content_page_id = p.id
  AND p.page_id = 'contact'
  AND r.content_json ? 'responseNote';
