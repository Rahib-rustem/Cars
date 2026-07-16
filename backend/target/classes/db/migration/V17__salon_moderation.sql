-- V17: Avtosalon self-serve moderation (status + pending profile)

ALTER TABLE dealers
    ADD COLUMN IF NOT EXISTS salon_status VARCHAR(30) NOT NULL DEFAULT 'NONE';

ALTER TABLE dealers
    ADD COLUMN IF NOT EXISTS pending_profile JSONB;

ALTER TABLE dealers
    ADD COLUMN IF NOT EXISTS profile_change_status VARCHAR(20) NOT NULL DEFAULT 'NONE';

ALTER TABLE dealers
    ADD COLUMN IF NOT EXISTS profile_reject_reason TEXT;

-- Existing verified dealers stay publicly visible
UPDATE dealers
SET salon_status = 'ACTIVE'
WHERE verified = true
  AND salon_status = 'NONE';

CREATE INDEX IF NOT EXISTS idx_dealers_salon_status ON dealers (salon_status);

CREATE INDEX IF NOT EXISTS idx_dealers_profile_change_pending
    ON dealers (profile_change_status)
    WHERE profile_change_status = 'PENDING';
