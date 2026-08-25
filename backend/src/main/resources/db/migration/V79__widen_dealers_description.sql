-- dealers.description was VARCHAR(1000), but every request DTO that writes it
-- (SalonProfileRequest, DealerProfileUpdateRequest, AdminUpdateDealerRequest) already
-- validates up to 4000 chars, and business-application "notes" (up to 2000 chars) gets
-- copied into it on showroom approval. The mismatch caused a generic 409
-- data.integrity_violation ("value too long for type character varying(1000)") whenever
-- a description near or past 1000 chars was saved. Widen the column to match the
-- already-established 4000-char validation ceiling.
ALTER TABLE dealers ALTER COLUMN description TYPE VARCHAR(4000);
