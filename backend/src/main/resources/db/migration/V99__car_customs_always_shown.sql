-- Product decision (2026-10-18): every by-order listing shows the customs estimate on top of the
-- price — no dealer opt-out. V98 had derived customs_shown from the legacy yes/no answer.
UPDATE cars
SET customs_shown = TRUE
WHERE available_by_order = TRUE;
