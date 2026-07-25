-- Soft-scrub published CMS of paused AI marketing phrases.
-- Showroom/AI leftovers are also filtered at read-time by public sanitizePublicInfoContent.

UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'AI dəstəkli qiymət analizi ilə ', '')::jsonb
WHERE content_json::text ILIKE '%AI dəstəkli qiymət analizi%';

UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'with AI-powered price analysis', '')::jsonb
WHERE content_json::text ILIKE '%AI-powered price analysis%';

UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'с AI-анализом цен', '')::jsonb
WHERE content_json::text ILIKE '%AI-анализ%';

UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'see AI price badge', 'compare similar listings')::jsonb
WHERE content_json::text ILIKE '%AI price badge%';

UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'AI qiymət nişanına baxın', 'oxşar elanlarla müqayisə edin')::jsonb
WHERE content_json::text ILIKE '%AI qiymət%';

UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'AI-значок цены', 'похожие объявления')::jsonb
WHERE content_json::text ILIKE '%AI-значок%';

UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'AI axtarış', 'axtarış')::jsonb
WHERE content_json::text ILIKE '%AI axtarış%';

UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'AI search', 'search')::jsonb
WHERE content_json::text ILIKE '%AI search%';

UPDATE content_pages
SET content_json = REPLACE(content_json::text, 'AI-поиск', 'поиск')::jsonb
WHERE content_json::text ILIKE '%AI-поиск%';
