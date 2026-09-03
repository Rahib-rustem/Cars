-- The Importer business type is removed. Every business is an Avtosalon (SHOWROOM);
-- the Diler/Distributor distinction is dealers.official_representative + the
-- OFFICIAL_REPRESENTATIVE brand grants, both of which are preserved untouched.
UPDATE dealers
    SET business_type = 'SHOWROOM'
    WHERE business_type = 'IMPORTER';

UPDATE business_applications
    SET business_type = 'SHOWROOM'
    WHERE business_type = 'IMPORTER';
