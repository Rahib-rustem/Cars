-- gemini-2.5-flash (seeded by V23) now 404s for new Google Cloud projects:
-- "This model models/gemini-2.5-flash is no longer available to new users."
-- Confirmed live against the real API. gemini-flash-latest is Google's rolling alias for
-- the current recommended flash model, so this doesn't need to be revisited every time
-- Google retires a dated model id. Only touches rows still on the original seeded value —
-- an environment where an admin already picked a different model keeps their choice.
UPDATE ai_settings
SET value = 'gemini-flash-latest'
WHERE key = 'gemini_model' AND value = 'gemini-2.5-flash';
