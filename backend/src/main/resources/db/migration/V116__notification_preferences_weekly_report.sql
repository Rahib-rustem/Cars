-- The first per-user notification setting (2026-11-05): a dealer can switch off the weekly report.
-- No row = the default (on). Only categories listed in NotificationPreferenceService.CONFIGURABLE
-- can be stored.
CREATE TABLE notification_preferences (
    user_id    BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category   VARCHAR(40) NOT NULL,
    enabled    BOOLEAN     NOT NULL,
    updated_at TIMESTAMP   NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, category)
);

-- One weekly report per dealer per week, even when several backend instances run the job at once.
CREATE TABLE dealer_weekly_reports (
    dealer_id  BIGINT    NOT NULL REFERENCES dealers(id) ON DELETE CASCADE,
    week_start DATE      NOT NULL,
    sent_at    TIMESTAMP NOT NULL DEFAULT now(),
    PRIMARY KEY (dealer_id, week_start)
);
