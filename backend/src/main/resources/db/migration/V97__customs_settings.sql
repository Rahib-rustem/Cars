-- Key/value state for the customs rate monitor: last benchmark breakdown per test case,
-- last seen government USD rate, API health, and when a rate change was last detected.
CREATE TABLE customs_settings (
    key        VARCHAR(100) PRIMARY KEY,
    value      VARCHAR(1000) NOT NULL,
    updated_at TIMESTAMP     NOT NULL DEFAULT NOW()
);
