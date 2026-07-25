-- Showroom program paused: remove salon-verification topics from contact CMS JSON.
UPDATE content_pages
SET content_json = (
    jsonb_set(
        content_json,
        '{topics}',
        COALESCE(
            (
                SELECT jsonb_agg(topic)
                FROM jsonb_array_elements(content_json -> 'topics') AS topic
                WHERE NOT (
                    COALESCE(topic ->> 'label', '') ~* 'salon|avtosalon|showroom|верификац'
                    OR COALESCE(topic ->> 'href', '') ~* 'avtosalon|/help/dealers|/dealers'
                )
            ),
            '[]'::jsonb
        )
    )
)
WHERE page_id = 'contact'
  AND content_json ? 'topics';

UPDATE content_page_revisions r
SET content_json = (
    jsonb_set(
        r.content_json,
        '{topics}',
        COALESCE(
            (
                SELECT jsonb_agg(topic)
                FROM jsonb_array_elements(r.content_json -> 'topics') AS topic
                WHERE NOT (
                    COALESCE(topic ->> 'label', '') ~* 'salon|avtosalon|showroom|верификац'
                    OR COALESCE(topic ->> 'href', '') ~* 'avtosalon|/help/dealers|/dealers'
                )
            ),
            '[]'::jsonb
        )
    )
)
FROM content_pages p
WHERE r.content_page_id = p.id
  AND p.page_id = 'contact'
  AND r.content_json ? 'topics';
