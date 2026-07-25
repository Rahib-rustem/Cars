-- Remove "meeting safety" section from buyer safety CMS (not on turbo.az) and renumber.

UPDATE content_pages
SET content_json = jsonb_set(
        jsonb_set(
            jsonb_set(
                content_json,
                '{sections}',
                COALESCE(
                    (
                        SELECT jsonb_agg(sec ORDER BY ord)
                        FROM (
                            SELECT
                                CASE sec->>'id'
                                    WHEN 'payment' THEN jsonb_set(
                                        sec,
                                        '{title}',
                                        to_jsonb(
                                            CASE
                                                WHEN locale = 'az' THEN '2. Ödəniş qaydaları'
                                                WHEN locale = 'ru' THEN '2. Оплата'
                                                ELSE '2. Payments'
                                            END
                                        )
                                    )
                                    WHEN 'documents' THEN jsonb_set(
                                        sec,
                                        '{title}',
                                        to_jsonb(
                                            CASE
                                                WHEN locale = 'az' THEN '3. Sənədlərin yoxlanması'
                                                WHEN locale = 'ru' THEN '3. Документы'
                                                ELSE '3. Documents'
                                            END
                                        )
                                    )
                                    WHEN 'scams' THEN jsonb_set(
                                        sec,
                                        '{title}',
                                        to_jsonb(
                                            CASE
                                                WHEN locale = 'az' THEN '4. Dolandırıcılıq siqnalları'
                                                WHEN locale = 'ru' THEN '4. Признаки мошенничества'
                                                ELSE '4. Scam signals'
                                            END
                                        )
                                    )
                                    WHEN 'report' THEN jsonb_set(
                                        sec,
                                        '{title}',
                                        to_jsonb(
                                            CASE
                                                WHEN locale = 'az' THEN '5. Pozuntu bildirin'
                                                WHEN locale = 'ru' THEN '5. Сообщить о нарушении'
                                                ELSE '5. Report abuse'
                                            END
                                        )
                                    )
                                    ELSE sec
                                END AS sec,
                                ord
                            FROM jsonb_array_elements(content_json -> 'sections') WITH ORDINALITY AS t(sec, ord)
                            WHERE sec->>'id' <> 'meeting'
                        ) filtered
                    ),
                    '[]'::jsonb
                )
            ),
            '{meta,description}',
            to_jsonb(
                CASE locale
                    WHEN 'az' THEN 'Avtomobil alarkən təhlükəsiz qalmaq üçün tövsiyələr: ödəniş, sənədlər və dolandırıcılıq siqnalları.'
                    WHEN 'ru' THEN 'Советы при покупке авто: оплата, документы, признаки мошенничества.'
                    ELSE 'Tips for safe car buying: payments, documents, and scam warning signs.'
                END
            )
        ),
        '{hero,subtitle}',
        to_jsonb(
            CASE locale
                WHEN 'az' THEN 'Şəxsən yoxlama və yerli alış üçün praktik tövsiyələr.'
                WHEN 'ru' THEN 'Практические советы при личном осмотре и локальной покупке.'
                ELSE 'Practical tips for in-person inspection and local purchases.'
            END
        )
    )
WHERE page_id = 'safety'
  AND content_json ? 'sections'
  AND EXISTS (
      SELECT 1
      FROM jsonb_array_elements(content_json -> 'sections') AS sec
      WHERE sec->>'id' = 'meeting'
  );
