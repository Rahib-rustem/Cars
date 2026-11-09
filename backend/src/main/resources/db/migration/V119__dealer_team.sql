-- Dealer team (2026-11-05). The salon's owner stays `dealers.user_id` (unchanged, no copy here);
-- this table holds the people the owner (or a manager) brought in. A user is active in at most one
-- salon, as owner or member — enforced here for members and in TeamService for owners.
CREATE TABLE dealer_operators (
    id         BIGSERIAL   PRIMARY KEY,
    dealer_id  BIGINT      NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
    user_id    BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role       VARCHAR(20) NOT NULL CHECK (role IN ('MANAGER', 'STAFF')),
    status     VARCHAR(20) NOT NULL CHECK (status IN ('ACTIVE', 'REVOKED')),
    invited_by BIGINT      REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP   NOT NULL DEFAULT now(),
    revoked_at TIMESTAMP
);
CREATE UNIQUE INDEX uq_dealer_operators_one_salon ON dealer_operators (user_id) WHERE status = 'ACTIVE';
CREATE INDEX idx_dealer_operators_dealer ON dealer_operators (dealer_id, status);

CREATE TABLE dealer_invitations (
    id         BIGSERIAL   PRIMARY KEY,
    dealer_id  BIGINT      NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
    phone      VARCHAR(20) NOT NULL,
    role       VARCHAR(20) NOT NULL CHECK (role IN ('MANAGER', 'STAFF')),
    status     VARCHAR(20) NOT NULL CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED', 'REVOKED')),
    invited_by BIGINT      REFERENCES users(id) ON DELETE SET NULL,
    sms_sent   BOOLEAN     NOT NULL DEFAULT FALSE,
    expires_at TIMESTAMP   NOT NULL,
    created_at TIMESTAMP   NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_dealer_invitations_pending ON dealer_invitations (dealer_id, phone) WHERE status = 'PENDING';
CREATE INDEX idx_dealer_invitations_phone ON dealer_invitations (phone, status);

-- Who in the team created a listing / wrote a reply (null = before teams, i.e. the owner).
ALTER TABLE cars ADD COLUMN created_by_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE inquiry_messages ADD COLUMN sent_by_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL;
