-- Contact page: drop separate abuse channel (single support inbox only).
UPDATE content_pages
SET content_json = (
    jsonb_set(
        content_json,
        '{channels}',
        COALESCE(
            (
                SELECT jsonb_agg(ch)
                FROM jsonb_array_elements(content_json -> 'channels') AS ch
                WHERE COALESCE(ch ->> 'id', '') <> 'abuse'
                  AND COALESCE(ch ->> 'label', '') !~* 'pozuntu|abuse|нарушен'
            ),
            '[]'::jsonb
        )
    )
)
WHERE page_id = 'contact'
  AND content_json ? 'channels';

UPDATE content_page_revisions r
SET content_json = (
    jsonb_set(
        r.content_json,
        '{channels}',
        COALESCE(
            (
                SELECT jsonb_agg(ch)
                FROM jsonb_array_elements(r.content_json -> 'channels') AS ch
                WHERE COALESCE(ch ->> 'id', '') <> 'abuse'
                  AND COALESCE(ch ->> 'label', '') !~* 'pozuntu|abuse|нарушен'
            ),
            '[]'::jsonb
        )
    )
)
FROM content_pages p
WHERE r.content_page_id = p.id
  AND p.page_id = 'contact'
  AND r.content_json ? 'channels';
