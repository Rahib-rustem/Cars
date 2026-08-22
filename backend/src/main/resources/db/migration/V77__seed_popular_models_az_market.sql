-- Curated per-make popular-model ranking for the Azerbaijan market, so the create-listing
-- model picker surfaces these first instead of leaving admins to hunt through hundreds of
-- rows (see docs research: turbo.az/market sources cross-checked against our own catalog).
--
-- Grouped makes (Mercedes, BMW, ...) expose one picker chip per vehicle_model_groups row
-- ("E-Class"), never per individual trim ("E 220 d") — so each UPDATE here targets BOTH
-- vehicle_models and vehicle_model_groups by name; whichever table actually has that row for
-- the make gets updated, the other affects zero rows. Nothing else about either table changes.

-- Mercedes (model groups)
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'E-Class';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'C-Class';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'G-Class';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'S-Class';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'GLE-Class';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 6 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'GLC-Class';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 7 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'Vito';

-- LADA (VAZ)
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = 'Granta';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = '2107';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = 'Niva';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = 'Vesta';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = '2114';
UPDATE vehicle_models SET popular = TRUE, sort_order = 6 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = '2115';
UPDATE vehicle_models SET popular = TRUE, sort_order = 7 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = 'Priora';

-- Hyundai
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Hyundai') AND name = 'Sonata';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Hyundai') AND name = 'Elantra';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Hyundai') AND name = 'Tucson';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Hyundai') AND name = 'Santa Fe';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Hyundai') AND name = 'Accent';
UPDATE vehicle_models SET popular = TRUE, sort_order = 6 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Hyundai') AND name = 'Creta';

-- Kia
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Kia') AND name = 'Sportage';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Kia') AND name = 'Sorento';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Kia') AND name = 'Cerato';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Kia') AND name = 'Rio';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Kia') AND name = 'K5';
UPDATE vehicle_models SET popular = TRUE, sort_order = 6 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Kia') AND name = 'Picanto';

-- Toyota
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Toyota') AND name = 'Camry';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Toyota') AND name = 'Land Cruiser Prado';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Toyota') AND name = 'RAV4';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Toyota') AND name = 'Corolla';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Toyota') AND name = 'Land Cruiser';
UPDATE vehicle_models SET popular = TRUE, sort_order = 6 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Toyota') AND name = 'Highlander';

-- BMW
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BMW') AND name = '5-series';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BMW') AND name = '3-series';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BMW') AND name = 'X5';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BMW') AND name = 'X6';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BMW') AND name = '7-series';

-- Nissan
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Nissan') AND name = 'Qashqai';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Nissan') AND name = 'Patrol';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Nissan') AND name = 'Almera';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Nissan') AND name = 'X-Trail';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Nissan') AND name = 'Tiida';

-- Chevrolet
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Chevrolet') AND name = 'Cobalt';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Chevrolet') AND name = 'Malibu';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Chevrolet') AND name = 'Captiva';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Chevrolet') AND name = 'Lacetti';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Chevrolet') AND name = 'Nexia';

-- Changan
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Changan') AND name = 'Eado';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Changan') AND name = 'CS 35';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Changan') AND name = 'CS 55 Plus';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Changan') AND name = 'Alsvin';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Changan') AND name = 'Uni-K';

-- Geely
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Geely') AND name = 'Monjaro';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Geely') AND name = 'Coolray';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Geely') AND name = 'Emgrand';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Geely') AND name = 'Atlas';

-- BYD
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BYD') AND name = 'Song Plus EV';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BYD') AND name = 'Seal';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BYD') AND name = 'Atto 3';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BYD') AND name = 'Han';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BYD') AND name = 'Dolphin';
UPDATE vehicle_models SET popular = TRUE, sort_order = 6 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BYD') AND name = 'Song Plus DM-İ';
