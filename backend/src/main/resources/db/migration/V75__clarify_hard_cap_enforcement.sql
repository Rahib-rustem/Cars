-- ai_hard_cap_usd previously described itself as only a "stricter warning" — since this
-- session's ListingModerationService change, reaching it actually stops paid Gemini/GPT calls
-- for the rest of the month (listings route straight to admin review instead). Update the
-- description to say so, so the admin panel doesn't undersell what this setting does.
UPDATE ai_settings SET description = 'Aylıq "sərt" xərc tavanı (USD) — keçiləndə ödənişli AI yoxlaması (Gemini/GPT) həmin ay üçün dayandırılır, elanlar birbaşa admin baxışına gedir'
    WHERE key = 'ai_hard_cap_usd';
