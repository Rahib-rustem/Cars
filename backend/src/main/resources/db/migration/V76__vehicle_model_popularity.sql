-- Mirrors vehicle_makes.popular/sort_order (V53) at the model level, so the create-listing
-- model picker can surface popular models first the same way the make list already does.
-- Lives on vehicle_model_groups too because grouped makes (Mercedes, BMW, ...) expose one
-- picker chip per GROUP ("E-Class"), never per individual trim row ("E 220 d") — popularity
-- for those makes must be marked on the group, not on the ungroupable trim variants.
ALTER TABLE vehicle_models ADD COLUMN popular BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE vehicle_models ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;

ALTER TABLE vehicle_model_groups ADD COLUMN popular BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE vehicle_model_groups ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
