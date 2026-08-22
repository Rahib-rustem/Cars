-- Replaces V77's estimate with real data: turbo.az's own model filter exposes a listing
-- count per model (data-count attribute); this migration ranks by that real count instead
-- of general market-knowledge articles, and expands coverage from 11 to 22 makes — the
-- makes that actually carry meaningful turbo.az listing volume in Azerbaijan. See the
-- research artifact for the full methodology and source numbers.
--
-- Reset first so no stale V77 pick (e.g. LADA Granta, Toyota Highlander, every prior
-- Changan/BYD guess) is left marked popular after this migration narrows/reorders the set.
UPDATE vehicle_models SET popular = FALSE, sort_order = 0 WHERE popular = TRUE;
UPDATE vehicle_model_groups SET popular = FALSE, sort_order = 0 WHERE popular = TRUE;

-- Mercedes (groups)
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'E-Class';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'C-Class';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'Vito';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'S-Class';
-- "Sprinter" (319 turbo.az listings) has no row in this catalog at all — commercial van,
-- same passenger-car-only scope gap as Ford Transit/GAZ GAZel. Next real group: ML-Class.
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mercedes') AND name = 'ML-Class';

-- BMW
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BMW') AND name = '5-series';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BMW') AND name = '3-series';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BMW') AND name = 'X5';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BMW') AND name = '7-series';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BMW') AND name = '4-series';

-- Hyundai
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Hyundai') AND name = 'Sonata';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Hyundai') AND name = 'Elantra';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Hyundai') AND name = 'Santa Fe';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Hyundai') AND name = 'Accent';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Hyundai') AND name = 'Tucson';

-- LADA (VAZ)
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = '2107';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = '2106';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = 'Niva';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = '2115';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'LADA (VAZ)') AND name = 'Priora';

-- Kia
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Kia') AND name = 'Sorento';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Kia') AND name = 'Rio';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Kia') AND name = 'Optima';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Kia') AND name = 'Sportage';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Kia') AND name = 'K5';

-- Toyota
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Toyota') AND name = 'Prius';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Toyota') AND name = 'Land Cruiser Prado';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Toyota') AND name = 'Camry';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Toyota') AND name = 'Corolla';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Toyota') AND name = 'RAV4';

-- Chevrolet
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Chevrolet') AND name = 'Cruze';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Chevrolet') AND name = 'Equinox';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Chevrolet') AND name = 'Malibu';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Chevrolet') AND name = 'Cobalt';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Chevrolet') AND name = 'Aveo';

-- Ford (Transit excluded — commercial van, out of this catalog's passenger-car scope)
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Ford') AND name = 'Fusion';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Ford') AND name = 'Focus';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Ford') AND name = 'Mustang';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Ford') AND name = 'Escape';

-- Changan
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Changan') AND name = 'Qiyuan Q07';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Changan') AND name = 'Uni-Z';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Changan') AND name = 'Oshan X5 Plus';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Changan') AND name = 'Eado';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Changan') AND name = 'CS 55 Plus';

-- Opel
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Opel') AND name = 'Astra';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Opel') AND name = 'Vectra';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Opel') AND name = 'Zafira';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Opel') AND name = 'Vita';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Opel') AND name = 'Meriva';

-- Nissan
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Nissan') AND name = 'Note';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Nissan') AND name = 'X-Trail';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Nissan') AND name = 'Sunny';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Nissan') AND name = 'Tiida';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Nissan') AND name = 'Juke';

-- GAZ (GAZel variants excluded — commercial vans; only the Volga sedan line applies here)
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'GAZ') AND name = '31105 "Volga"';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'GAZ') AND name = '3110 "Volga"';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'GAZ') AND name = '24 "Volga"';

-- Land Rover
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Land Rover') AND name = 'Range Rover';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Land Rover') AND name = 'Discovery';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Land Rover') AND name = 'Defender';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Land Rover') AND name = 'Discovery Sport';

-- Lexus (groups — same class-based naming as Mercedes/BMW)
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Lexus') AND name = 'LX-series';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Lexus') AND name = 'RX-series';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Lexus') AND name = 'ES-series';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Lexus') AND name = 'GX-series';

-- Volkswagen
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Volkswagen') AND name = 'Passat';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Volkswagen') AND name = 'Touareg';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Volkswagen') AND name = 'Jetta';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Volkswagen') AND name = 'Polo';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Volkswagen') AND name = 'Golf';

-- Mitsubishi
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mitsubishi') AND name = 'Pajero';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mitsubishi') AND name = 'L200';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mitsubishi') AND name = 'Outlander';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Mitsubishi') AND name = 'Pajero io';

-- Porsche (both tables — "Cayenne"/"Panamera" exist as both a group and a flat model row
-- in this catalog; mark whichever the picker actually surfaces)
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Porsche') AND name = 'Cayenne';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Porsche') AND name = 'Cayenne';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Porsche') AND name = 'Panamera';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Porsche') AND name = 'Panamera';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Porsche') AND name = 'Macan';

-- Audi (same both-tables situation as Porsche for "A6"/"A4"/"Q5")
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Audi') AND name = 'A6';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Audi') AND name = 'A6';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Audi') AND name = 'A4';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Audi') AND name = 'A4';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Audi') AND name = 'Q7';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Audi') AND name = 'Q5';
UPDATE vehicle_model_groups SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Audi') AND name = 'Q5';

-- BYD
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BYD') AND name = 'Destroyer 05';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BYD') AND name = 'Seal 05';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BYD') AND name = 'Qin Plus';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BYD') AND name = 'Leopard 7';
UPDATE vehicle_models SET popular = TRUE, sort_order = 5 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'BYD') AND name = 'F3';

-- Honda
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Honda') AND name = 'Accord';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Honda') AND name = 'Insight';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Honda') AND name = 'Civic';
UPDATE vehicle_models SET popular = TRUE, sort_order = 4 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Honda') AND name = 'CR-V';

-- Renault
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Renault') AND name = 'Megane';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Renault') AND name = 'Scenic';
UPDATE vehicle_models SET popular = TRUE, sort_order = 3 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Renault') AND name = 'Logan';

-- Jeep
UPDATE vehicle_models SET popular = TRUE, sort_order = 1 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Jeep') AND name = 'Wrangler';
UPDATE vehicle_models SET popular = TRUE, sort_order = 2 WHERE make_id = (SELECT id FROM vehicle_makes WHERE name = 'Jeep') AND name = 'Grand Cherokee';
