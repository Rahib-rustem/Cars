-- Dealer bulk import (2026-11-05): a checked file waits here between "preview" and "create drafts",
-- so the confirmed rows are exactly the rows the dealer saw (the file is never re-uploaded or
-- re-read), and confirming twice creates nothing twice. Rows older than 30 minutes are refused.
CREATE TABLE listing_import_previews (
    token        UUID        PRIMARY KEY,
    user_id      BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rows_json    JSONB       NOT NULL,
    created_at   TIMESTAMP   NOT NULL DEFAULT now(),
    committed_at TIMESTAMP,
    result_json  JSONB
);

CREATE INDEX idx_listing_import_previews_created_at ON listing_import_previews (created_at);
