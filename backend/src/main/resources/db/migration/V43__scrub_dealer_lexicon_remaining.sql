-- Finish public CMS dealer/showroom lexicon scrub (showroom program paused).

-- Drop residual dealer contact channel / topics if still present.
UPDATE content_pages
SET content_json = (
    CASE
        WHEN content_json ? 'channels' THEN
            jsonb_set(
                content_json,
                '{channels}',
                COALESCE(
                    (
                        SELECT jsonb_agg(ch)
                        FROM jsonb_array_elements(content_json -> 'channels') AS ch
                        WHERE COALESCE(ch ->> 'id', '') NOT IN ('dealers', 'abuse')
                          AND COALESCE(ch ->> 'value', '') !~* 'dealers@'
                          AND COALESCE(ch ->> 'href', '') !~* 'dealers@'
                    ),
                    '[]'::jsonb
                )
            )
        ELSE content_json
    END
)
WHERE page_id = 'contact';

UPDATE content_pages
SET content_json = (
    CASE
        WHEN content_json ? 'topics' THEN
            jsonb_set(
                content_json,
                '{topics}',
                COALESCE(
                    (
                        SELECT jsonb_agg(topic)
                        FROM jsonb_array_elements(content_json -> 'topics') AS topic
                        WHERE NOT (
                            COALESCE(topic ->> 'label', '') ~* 'salon|avtosalon|showroom|diler|dealer|дилер|верификац'
                            OR COALESCE(topic ->> 'href', '') ~* 'avtosalon|/help/dealers|/dealers'
                        )
                    ),
                    '[]'::jsonb
                )
            )
        ELSE content_json
    END
)
WHERE page_id = 'contact';

UPDATE content_pages SET content_json = REPLACE(content_json::text, 'Dilerlər və salonlar', 'Satıcılar')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%Dilerlər və salonlar%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'Dealers and salons', 'Sellers')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%Dealers and salons%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'Adi diler', 'Adi satıcı')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%Adi diler%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'Regular dealer', 'Regular seller')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%Regular dealer%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'Обычный дилер', 'Обычный продавец')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%Обычный дилер%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'Diler doğrulaması', 'Biznes dəstəyi')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%Diler doğrulaması%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'Diler doğulaması', 'Biznes dəstəyi')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%Diler doğulaması%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'Dealer verification', 'Business support')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%Dealer verification%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'Верификация дилеров', 'Бизнес-поддержка')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%Верификация дилеров%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'dealers@avtoline.az', 'support.avtoline@gmail.com')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%dealers@avtoline.az%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'dealers@cars.az', 'support.avtoline@gmail.com')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%dealers@cars.az%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'dilerlər', 'biznes hesabları')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%dilerlər%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'Dilerlər', 'Biznes hesabları')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%Dilerlər%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'və ya diler', 'və ya biznes hesabı')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%və ya diler%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, ' diler', ' satıcı')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '% diler%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, ' Diler', ' Satıcı')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '% Diler%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, ' dealer', ' seller')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '% dealer%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, ' Dealer', ' Seller')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '% Dealer%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, ' dealers', ' business accounts')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '% dealers%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, ' Dealers', ' Business accounts')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '% Dealers%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, ' дилер', ' продавец')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '% дилер%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, ' Дилер', ' Продавец')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '% Дилер%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'дилеров', 'продавцов')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%дилеров%';
UPDATE content_pages SET content_json = REPLACE(content_json::text, 'дилерам', 'продавцам')::jsonb WHERE page_id <> 'dealers-help' AND content_json::text LIKE '%дилерам%';

-- FAQ: drop items that still market dealer tiers / salon verification.
UPDATE content_pages
SET content_json = jsonb_set(
    content_json,
    '{categories}',
    COALESCE(
        (
            SELECT jsonb_agg(
                jsonb_set(
                    cat,
                    '{items}',
                    COALESCE(
                        (
                            SELECT jsonb_agg(item)
                            FROM jsonb_array_elements(cat -> 'items') AS item
                            WHERE COALESCE(item ->> 'question', '') || ' ' || COALESCE(item ->> 'answer', '')
                                  !~* 'diler|dealer|дилер|doğrulanmış salon|verified salon|проверенный салон|dealers@|avtosalon'
                        ),
                        '[]'::jsonb
                    )
                )
            )
            FROM jsonb_array_elements(content_json -> 'categories') AS cat
            WHERE jsonb_array_length(
                COALESCE(
                    (
                        SELECT jsonb_agg(item)
                        FROM jsonb_array_elements(cat -> 'items') AS item
                        WHERE COALESCE(item ->> 'question', '') || ' ' || COALESCE(item ->> 'answer', '')
                              !~* 'diler|dealer|дилер|doğrulanmış salon|verified salon|проверенный салон|dealers@|avtosalon'
                    ),
                    '[]'::jsonb
                )
            ) > 0
        ),
        '[]'::jsonb
    )
)
WHERE page_id = 'faq'
  AND content_json ? 'categories';

-- Legal pages: drop paragraphs/bullets that still mention dealer tiers.
UPDATE content_pages
SET content_json = jsonb_set(
    content_json,
    '{sections}',
    COALESCE(
        (
            SELECT jsonb_agg(
                jsonb_set(
                    jsonb_set(
                        sec,
                        '{paragraphs}',
                        COALESCE(
                            (
                                SELECT jsonb_agg(to_jsonb(p))
                                FROM jsonb_array_elements_text(COALESCE(sec -> 'paragraphs', '[]'::jsonb)) AS p
                                WHERE p !~* 'diler|dealer|дилер|doğrulanmış salon|verified salon|проверенный салон|dealers@|Adi satıcı:|Regular seller:|Обычный продавец:'
                            ),
                            '[]'::jsonb
                        )
                    ),
                    '{bullets}',
                    COALESCE(
                        (
                            SELECT jsonb_agg(to_jsonb(b))
                            FROM jsonb_array_elements_text(COALESCE(sec -> 'bullets', '[]'::jsonb)) AS b
                            WHERE b !~* 'diler|dealer|дилер|doğrulanmış salon|verified salon|проверенный салон|dealers@'
                        ),
                        '[]'::jsonb
                    )
                )
            )
            FROM jsonb_array_elements(content_json -> 'sections') AS sec
            WHERE COALESCE(sec ->> 'id', '') <> 'dealers'
              AND (
                  jsonb_array_length(
                      COALESCE(
                          (
                              SELECT jsonb_agg(to_jsonb(p))
                              FROM jsonb_array_elements_text(COALESCE(sec -> 'paragraphs', '[]'::jsonb)) AS p
                              WHERE p !~* 'diler|dealer|дилер|doğrulanmış salon|verified salon|проверенный салон|dealers@|Adi satıcı:|Regular seller:|Обычный продавец:'
                          ),
                          '[]'::jsonb
                      )
                  ) > 0
                  OR jsonb_array_length(
                      COALESCE(
                          (
                              SELECT jsonb_agg(to_jsonb(b))
                              FROM jsonb_array_elements_text(COALESCE(sec -> 'bullets', '[]'::jsonb)) AS b
                              WHERE b !~* 'diler|dealer|дилер|doğrulanmış salon|verified salon|проверенный салон|dealers@'
                          ),
                          '[]'::jsonb
                      )
                  ) > 0
              )
        ),
        '[]'::jsonb
    )
)
WHERE page_id IN ('posting-rules', 'terms', 'privacy', 'cookies', 'safety', 'law', 'order-recommendations')
  AND content_json ? 'sections';

UPDATE content_page_revisions SET content_json = REPLACE(content_json::text, 'dealers@avtoline.az', 'support.avtoline@gmail.com')::jsonb WHERE content_json::text LIKE '%dealers@avtoline.az%';
UPDATE content_page_revisions SET content_json = REPLACE(content_json::text, 'dilerlər', 'biznes hesabları')::jsonb WHERE content_json::text LIKE '%dilerlər%';
UPDATE content_page_revisions SET content_json = REPLACE(content_json::text, 'və ya diler', 'və ya biznes hesabı')::jsonb WHERE content_json::text LIKE '%və ya diler%';
UPDATE content_page_revisions SET content_json = REPLACE(content_json::text, 'Dilerlər və salonlar', 'Satıcılar')::jsonb WHERE content_json::text LIKE '%Dilerlər və salonlar%';
