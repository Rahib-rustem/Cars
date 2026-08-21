-- These 6 settings have no corresponding feature in the codebase (verified: zero references
-- anywhere in backend/src/main/java) — mark them clearly in the admin panel so toggling them
-- isn't mistaken for having any effect.
UPDATE ai_settings SET description = description || ' — HAZIRDA AKTİV DEYİL, funksiya tikilməyib'
    WHERE key IN (
        'ai_search_enabled',
        'ai_description_enabled',
        'ai_price_badge_enabled',
        'vin_autofill_enabled',
        'ai_search_daily_limit_buyer',
        'ai_search_daily_limit_dealer'
    );

-- openai_fallback_enabled implied a real on/off switch, but the Gemini->GPT escalation it was
-- meant to gate is unconditional in code (ListingModerationService always calls
-- openAiPolicyFallbackClient when Gemini isn't a clean approval) — the setting was never
-- actually read anywhere, so remove it rather than leave a toggle that silently does nothing.
DELETE FROM ai_settings WHERE key = 'openai_fallback_enabled';
