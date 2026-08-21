-- V73 appended "— HAZIRDA AKTİV DEYİL..." directly into the description text, which just
-- rendered as plain gray text with no visual distinction. Revert to the clean description —
-- the "inactive" indicator is now a proper orange badge in the admin UI instead (frontend
-- keeps its own list of these known-unbuilt-feature keys).
UPDATE ai_settings
    SET description = replace(description, ' — HAZIRDA AKTİV DEYİL, funksiya tikilməyib', '')
    WHERE key IN (
        'ai_search_enabled',
        'ai_description_enabled',
        'ai_price_badge_enabled',
        'vin_autofill_enabled',
        'ai_search_daily_limit_buyer',
        'ai_search_daily_limit_dealer'
    );
