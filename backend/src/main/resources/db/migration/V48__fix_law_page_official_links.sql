-- Fix broken law-page outbound links (e-qanun /code/ → /framework/, e-gov services).

UPDATE content_pages
SET content_json = REPLACE(
        REPLACE(
            REPLACE(
                REPLACE(content_json::text,
                    'https://e-qanun.az/code/35399',
                    'https://e-qanun.az/framework/3423'
                ),
                'https://e-qanun.az/code/34210',
                'https://e-qanun.az/framework/32184'
            ),
            'https://www.gov.az/az/services-for-citizens-and-businesses/transport',
            'https://www.e-gov.az/az/services'
        ),
        'https://e-qanun.az/framework/35399',
        'https://e-qanun.az/framework/3423'
    )::jsonb
WHERE page_id = 'law';
