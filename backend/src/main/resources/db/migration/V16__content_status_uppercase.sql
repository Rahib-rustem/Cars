-- Align content_pages.status with Java enum (DRAFT / PUBLISHED)

UPDATE content_pages
SET status = UPPER(status)
WHERE status IN ('draft', 'published');

ALTER TABLE content_pages DROP CONSTRAINT IF EXISTS chk_content_pages_status;

ALTER TABLE content_pages
    ALTER COLUMN status SET DEFAULT 'DRAFT';

ALTER TABLE content_pages
    ADD CONSTRAINT chk_content_pages_status
        CHECK (status IN ('DRAFT', 'PUBLISHED'));
