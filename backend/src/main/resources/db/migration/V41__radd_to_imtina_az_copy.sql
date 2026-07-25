-- AZ copy: never use «Rədd» — use «İmtina» (and grammatical forms).
UPDATE content_pages
SET content_json = REPLACE(
        REPLACE(
            REPLACE(
                REPLACE(
                    REPLACE(
                        REPLACE(content_json::text, 'Rədd səbəbi', 'İmtina səbəbi'),
                        'rədd səbəbini', 'imtina səbəbini'
                    ),
                    'rədd olundu', 'imtina olundu'
                ),
                'rədd edə', 'imtina edə'
            ),
            'rəddinə', 'imtinasına'
        ),
        'Rədd ', 'İmtina '
    )::jsonb
WHERE locale = 'az'
  AND content_json::text ~* 'rədd';

UPDATE content_page_revisions r
SET content_json = REPLACE(
        REPLACE(
            REPLACE(
                REPLACE(
                    REPLACE(
                        REPLACE(r.content_json::text, 'Rədd səbəbi', 'İmtina səbəbi'),
                        'rədd səbəbini', 'imtina səbəbini'
                    ),
                    'rədd olundu', 'imtina olundu'
                ),
                'rədd edə', 'imtina edə'
            ),
            'rəddinə', 'imtinasına'
        ),
        'Rədd ', 'İmtina '
    )::jsonb
FROM content_pages p
WHERE r.content_page_id = p.id
  AND p.locale = 'az'
  AND r.content_json::text ~* 'rədd';
