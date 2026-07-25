-- Remove credit-sales guidance from posting-rules CMS (not needed in public rules).

UPDATE content_pages
SET content_json = jsonb_set(
    content_json,
    '{sections}',
    (
        SELECT jsonb_agg(
            CASE
                WHEN sec ->> 'id' = 'price' THEN
                    jsonb_set(
                        jsonb_set(
                            sec,
                            '{title}',
                            to_jsonb(
                                CASE locale
                                    WHEN 'az' THEN '4. Qiymət'
                                    WHEN 'ru' THEN '4. Цена'
                                    ELSE '4. Price'
                                END
                            )
                        ),
                        '{paragraphs}',
                        COALESCE(
                            (
                                SELECT jsonb_agg(to_jsonb(
                                    CASE
                                        WHEN p ~ '^4\.3\.' THEN regexp_replace(p, '^4\.3\.', '4.2.')
                                        ELSE p
                                    END
                                ))
                                FROM jsonb_array_elements_text(COALESCE(sec -> 'paragraphs', '[]'::jsonb)) AS p
                                WHERE p !~* 'Kreditlə satış|If sold on credit|Кредит — условия|credit, state terms|faiz dərəcəsini'
                            ),
                            '[]'::jsonb
                        )
                    )
                ELSE sec
            END
            ORDER BY ord
        )
        FROM jsonb_array_elements(content_json -> 'sections') WITH ORDINALITY AS t(sec, ord)
    )
)
WHERE page_id = 'posting-rules'
  AND content_json ? 'sections';
