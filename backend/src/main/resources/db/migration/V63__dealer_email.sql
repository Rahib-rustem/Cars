-- Optional public-facing salon contact email — separate from the account's login email
-- (users.email), so a dealer's personal inbox is never shown to customers.
ALTER TABLE dealers
    ADD COLUMN IF NOT EXISTS email VARCHAR(255);
