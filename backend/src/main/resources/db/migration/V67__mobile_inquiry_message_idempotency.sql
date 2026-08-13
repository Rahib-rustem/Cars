ALTER TABLE inquiry_messages
    ADD COLUMN mobile_submission_key VARCHAR(64),
    ADD COLUMN mobile_submission_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX uq_inquiry_messages_mobile_submission
    ON inquiry_messages (mobile_submission_user_id, mobile_submission_key)
    WHERE mobile_submission_key IS NOT NULL;
