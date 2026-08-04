-- Links a user's phone to a Telegram chat once they've started the bot and shared their
-- contact. Nullable — most users won't have linked Telegram; OTP falls back to SMS for them.
ALTER TABLE users ADD COLUMN telegram_chat_id VARCHAR(64) NULL;
CREATE UNIQUE INDEX uq_users_telegram_chat_id ON users (telegram_chat_id) WHERE telegram_chat_id IS NOT NULL;
