-- Align posting-rules photo minimum with product rule: at least 3 photos.

UPDATE content_pages
SET content_json = REPLACE(
        REPLACE(
            REPLACE(content_json::text,
                '2.1. Minimum 1 şəkil mütləqdir; tövsiyə olunan 3 rakurs: ön, arxa və salon (qəzalı avtomobillər istisna olmaqla).',
                '2.1. Minimum 3 şəkil mütləqdir: ön, arxa və salon (qəzalı avtomobillər üçün salon şəkli məcburi deyil, lakin ümumi minimum 3 qalır).'
            ),
            '2.1. Minimum 1 photo required; 3 angles recommended: front, rear, and interior (except damaged cars).',
            '2.1. At least 3 photos are required: front, rear, and interior (interior optional for damaged cars, but the overall minimum remains 3).'
        ),
        '2.1. Минимум 1 фото; рекомендуется 3 ракурса: спереди, сзади, салон (кроме битых).',
        '2.1. Минимум 3 фото: спереди, сзади и салон (для битых салон необязателен, но общий минимум — 3).'
    )::jsonb
WHERE page_id = 'posting-rules'
  AND (
      content_json::text LIKE '%2.1. Minimum 1%'
      OR content_json::text LIKE '%2.1. Минимум 1%'
  );
