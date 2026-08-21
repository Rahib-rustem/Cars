-- ai_settings.description has no locale column (this app's established pattern is
-- hardcoded-Azerbaijani backend strings, not a full i18n key system for admin-only text) —
-- update the seed rows in place so the admin panel shows real Azerbaijani text instead of
-- the original English seed descriptions.
UPDATE ai_settings SET description = 'AI ilə təbii dildə axtarışı aktiv edir (GPT-4o-mini)'
    WHERE key = 'ai_search_enabled';
UPDATE ai_settings SET description = 'Elan yaradarkən AI ilə təsvir generatorunu aktiv edir'
    WHERE key = 'ai_description_enabled';
UPDATE ai_settings SET description = 'AI moderasiya sistemini (Gemini/GPT) aktiv edir — söndürülsə, hər elan avtomatik admin baxışına gedir'
    WHERE key = 'ai_moderation_enabled';
UPDATE ai_settings SET description = 'Qiymət nişanlarının (sərfəli/bahalı) AI hesablamasını aktiv edir'
    WHERE key = 'ai_price_badge_enabled';
UPDATE ai_settings SET description = 'VIN koduna görə avtomatik məlumat doldurmasını aktiv edir (NHTSA/VINaudit)'
    WHERE key = 'vin_autofill_enabled';
UPDATE ai_settings SET description = 'Bir alıcının gündə edə biləcəyi maksimum AI-axtarış sayı'
    WHERE key = 'ai_search_daily_limit_buyer';
UPDATE ai_settings SET description = 'Bir dilerin gündə edə biləcəyi maksimum AI-axtarış sayı'
    WHERE key = 'ai_search_daily_limit_dealer';
UPDATE ai_settings SET description = 'Elan moderasiyası üçün istifadə olunan Gemini model ID-si'
    WHERE key = 'gemini_model';
UPDATE ai_settings SET description = 'Aylıq "yumşaq" xərc həddi (USD) — keçiləndə admin xəbərdarlıq alır, sistem dayanmır'
    WHERE key = 'ai_monthly_budget_usd';
UPDATE ai_settings SET description = 'Aylıq "sərt" xərc tavanı (USD) — keçiləndə admin daha ciddi xəbərdarlıq alır'
    WHERE key = 'ai_hard_cap_usd';
UPDATE ai_settings SET description = 'TRUSTED satıcının AI-təsdiqlənmiş elanı avtomatik dərc olunsunmu'
    WHERE key = 'moderation_auto_publish_trusted';
UPDATE ai_settings SET description = 'Gemini uğursuz olanda GPT-4o-mini-yə keçidi aktiv edir'
    WHERE key = 'openai_fallback_enabled';
UPDATE ai_settings
    SET description = 'Şəkillərdə yad sayt/marketplace damğası (watermark) yoxlamasını aktiv edir'
    WHERE key = 'moderation_watermark_check_enabled';
