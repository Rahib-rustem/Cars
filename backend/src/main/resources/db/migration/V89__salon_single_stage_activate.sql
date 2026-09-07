-- Single-stage business flow: admin approval takes the salon live immediately, so the
-- old intermediate salon-profile states no longer exist. Dealers mid-way through the old
-- two-stage flow are activated; an empty logo/cover now falls back to the name initial /
-- name text, and the profile stays editable.
UPDATE dealers
    SET salon_status = 'ACTIVE'
    WHERE salon_status IN ('DRAFT', 'PENDING_REVIEW', 'READY');
