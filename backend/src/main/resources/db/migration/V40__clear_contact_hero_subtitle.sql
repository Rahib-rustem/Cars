-- Contact page: remove "our team is ready…" hero subtitle.
UPDATE content_pages
SET content_json = jsonb_set(content_json, '{hero,subtitle}', '""'::jsonb)
WHERE page_id = 'contact'
  AND content_json #> '{hero,subtitle}' IS NOT NULL;

UPDATE content_page_revisions r
SET content_json = jsonb_set(r.content_json, '{hero,subtitle}', '""'::jsonb)
FROM content_pages p
WHERE r.content_page_id = p.id
  AND p.page_id = 'contact'
  AND r.content_json #> '{hero,subtitle}' IS NOT NULL;
