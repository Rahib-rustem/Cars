-- Records which admin approved/rejected a listing — ai_moderation_events already stores every
-- moderation decision (AI and ADMIN stage alike) but never who, on the admin side, made the
-- call. Nullable: historic ADMIN-stage rows predate this and stay unattributed, which is
-- honest (we don't know), not a data-integrity problem.
ALTER TABLE ai_moderation_events ADD COLUMN admin_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL;
