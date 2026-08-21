UPDATE ai_settings
SET value = 'gemini-3.5-flash-lite', updated_at = CURRENT_TIMESTAMP
WHERE key = 'gemini_model'
  AND value IN ('gemini-flash-latest', 'gemini-3.7-flash');
