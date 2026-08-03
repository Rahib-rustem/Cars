-- Symmetric read tracking: `read` already tracked "unread for seller" (buyer sent last).
-- `buyer_read` tracks the mirror state for the buyer side, so both roles can mark their own
-- half of a thread read independently. Default true so existing threads don't suddenly appear
-- as unread for buyers who already saw them before this column existed.
ALTER TABLE inquiries ADD COLUMN buyer_read BOOLEAN NOT NULL DEFAULT true;
