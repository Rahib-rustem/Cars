-- Every uploaded object is registered with its owner and state (MEDIA-SEC-001…005).
-- Before: the server knew an upload only by its URL — anyone holding a guest photo's URL
-- (draft id inside it) could re-presign or "confirm" it (overwrite / delete a live photo), an
-- owner could re-presign a moderated photo's key, and a listing could attach any URL of the
-- right shape, someone else's or never validated. Now:
--   PENDING   — presigned, may be PUT and confirmed by its owner only;
--   CONFIRMED — passed /media/confirm (validated + normalised), attachable by its owner only;
--   ATTACHED  — on a listing (car_id), never re-presigned, re-confirmed or deleted by confirm.
CREATE TABLE media_uploads (
    id            BIGSERIAL PRIMARY KEY,
    storage_key   VARCHAR(300) NOT NULL UNIQUE,  -- relative key, without the "uploads/" prefix
    owner_user_id BIGINT,                          -- no FK: a row outliving its user is harmless
    draft_id      VARCHAR(36),
    media_type    VARCHAR(16)  NOT NULL,
    status        VARCHAR(16)  NOT NULL,
    car_id        BIGINT,                          -- no FK: ids are never reused; a deleted listing's row only keeps its file unclaimable
    width         INTEGER,
    height        INTEGER,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    confirmed_at  TIMESTAMP,
    attached_at   TIMESTAMP,
    CONSTRAINT media_uploads_owner_or_draft CHECK (owner_user_id IS NOT NULL OR draft_id IS NOT NULL)
);

CREATE INDEX idx_media_uploads_owner ON media_uploads (owner_user_id);
CREATE INDEX idx_media_uploads_car ON media_uploads (car_id);
