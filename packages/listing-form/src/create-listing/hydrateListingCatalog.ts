import type { VehicleGeneration, VehicleModelProfile, VehicleModification } from '@cars/types';
import type { CatalogApi } from '../api/catalogApi';
import { mapCatalogFuelName, mapCatalogTransmissionName } from './catalogMappers';
import type { ListingFormState } from './listingFormSchema';
import { resolveCatalogIds } from './resolveCatalogIds';

function norm(s: string | null | undefined): string {
  return (s ?? '').trim().toLowerCase();
}

function generationCoversYear(gen: VehicleGeneration, year: number): boolean {
  const from = gen.yearFrom ?? null;
  const to = gen.yearTo ?? null;
  if (from != null && year < from) return false;
  if (to != null && year > to) return false;
  if (from == null && to == null && gen.yearsLabel) {
    const nums = gen.yearsLabel.match(/\d{4}/g)?.map(Number) ?? [];
    if (nums.length >= 2) return year >= nums[0] && year <= nums[1];
    if (nums.length === 1) return year === nums[0];
  }
  return from != null || to != null;
}

function litersClose(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.06;
}

function scoreModification(mod: VehicleModification, form: ListingFormState): number {
  let score = 0;
  if (form.modificationId && mod.id === form.modificationId) return 1000;

  const formFuel = form.fuelType;
  const modFuel = (mod.fuelType as typeof formFuel) || mapCatalogFuelName(mod.fuelTypeName ?? '');
  if (formFuel && modFuel && formFuel === modFuel) score += 20;
  if (form.fuelTypeId && mod.fuelTypeId === form.fuelTypeId) score += 25;

  const formTrans = form.transmission;
  const modTrans =
    (mod.transmission as typeof formTrans) || mapCatalogTransmissionName(mod.transmissionName ?? '');
  if (formTrans && modTrans && formTrans === modTrans) score += 20;
  if (form.transmissionId && mod.transmissionId === form.transmissionId) score += 25;

  if (form.drivetrainId && mod.gearId === form.drivetrainId) score += 15;
  if (form.drivetrain && mod.gearName && norm(form.drivetrain) === norm(mod.gearName)) score += 10;

  const formLiters = form.engineSize ? Number(form.engineSize) : NaN;
  if (!Number.isNaN(formLiters) && mod.engineCapacityLiters != null) {
    if (litersClose(formLiters, mod.engineCapacityLiters)) score += 30;
  } else if (!Number.isNaN(formLiters) && mod.engineVolumeCc != null) {
    if (litersClose(formLiters, mod.engineVolumeCc / 1000)) score += 30;
  }

  const formHp = form.horsepower ? Number(form.horsepower) : NaN;
  if (!Number.isNaN(formHp) && mod.powerHp != null && formHp === mod.powerHp) score += 30;

  return score;
}

function matchFromProfile(form: ListingFormState, profile: VehicleModelProfile): Partial<ListingFormState> {
  const patch: Partial<ListingFormState> = {};
  const year = Number(form.year);

  if (profile.generations?.length) {
    let gen =
      (form.generationId
        ? profile.generations.find((g) => g.id === form.generationId)
        : undefined) ??
      (Number.isFinite(year)
        ? profile.generations.find((g) => generationCoversYear(g, year))
        : undefined);

    if (!gen && profile.generations.length === 1) gen = profile.generations[0];

    if (gen) {
      patch.generationId = gen.id;
      patch.generationName = gen.name || gen.yearsLabel || gen.id;
    }
  }

  if (form.bodyType) {
    const cat = profile.categories.find((c) => norm(c.name) === norm(form.bodyType));
    if (cat) {
      patch.bodyTypeId = cat.id;
      patch.bodyType = cat.name;
    }
  }

  if (profile.fuelTypes?.length) {
    const fuel =
      profile.fuelTypes.find((f) => form.fuelTypeId && f.id === form.fuelTypeId) ??
      profile.fuelTypes.find((f) => mapCatalogFuelName(f.name) === form.fuelType) ??
      profile.fuelTypes.find((f) => norm(f.name) === norm(form.fuelType));
    if (fuel) {
      patch.fuelTypeId = fuel.id;
      const mapped = mapCatalogFuelName(fuel.name);
      if (mapped) patch.fuelType = mapped;
    }
  }

  if (profile.gears?.length) {
    const gear =
      profile.gears.find((g) => form.drivetrainId && g.id === form.drivetrainId) ??
      profile.gears.find((g) => norm(g.name) === norm(form.drivetrain));
    if (gear) {
      patch.drivetrainId = gear.id;
      patch.drivetrain = gear.name;
    }
  }

  if (profile.transmissions?.length) {
    const trans =
      profile.transmissions.find((tr) => form.transmissionId && tr.id === form.transmissionId) ??
      profile.transmissions.find((tr) => mapCatalogTransmissionName(tr.name) === form.transmission) ??
      profile.transmissions.find((tr) => norm(tr.name) === norm(form.transmission));
    if (trans) {
      patch.transmissionId = trans.id;
      const mapped = mapCatalogTransmissionName(trans.name);
      if (mapped) patch.transmission = mapped;
    }
  }

  if (profile.modifications?.length) {
    let best: VehicleModification | undefined;
    let bestScore = 0;
    for (const mod of profile.modifications) {
      const score = scoreModification(mod, { ...form, ...patch });
      if (score > bestScore) {
        bestScore = score;
        best = mod;
      }
    }
    if (best && bestScore >= 40) {
      patch.modificationId = best.id;
      if (best.fuelTypeId) patch.fuelTypeId = best.fuelTypeId;
      if (best.gearId) {
        patch.drivetrainId = best.gearId;
        if (best.gearName) patch.drivetrain = best.gearName;
      }
      if (best.transmissionId) patch.transmissionId = best.transmissionId;
      if (best.engineCapacityLiters != null) {
        patch.engineSize = String(best.engineCapacityLiters);
      }
      if (best.powerHp != null) patch.horsepower = String(best.powerHp);
      if (best.seats != null) patch.seats = String(best.seats);
      if (best.doors != null) patch.doors = String(best.doors);
    }
  }

  return patch;
}

/**
 * Resolve make/model + year-scoped cascade IDs so edit UI matches create options. Moved from
 * apps/public/src/modules/dashboard/services (2026-11-25); the catalog calls are now a parameter.
 *
 * @param vehicleCatalogApi - The catalog calls on the app's client (`useCatalogApi()`).
 * @param form - The form built from the saved listing (names only, no catalog ids).
 * @returns The same form with every id the catalog could match; unchanged when nothing matched.
 *
 * @example
 * const form = await hydrateListingCatalog(catalog, listingToForm(car));
 */
export async function hydrateListingCatalog(
  vehicleCatalogApi: CatalogApi,
  form: ListingFormState,
): Promise<ListingFormState> {
  const ids = await resolveCatalogIds(vehicleCatalogApi, form.make, form.model);
  if (!ids) return form;

  let next: ListingFormState = {
    ...form,
    makeId: ids.makeId,
    modelId: ids.modelId,
  };

  const year = Number(next.year);
  const yearParam = Number.isFinite(year) ? year : undefined;

  try {
    const baseProfile = (
      await vehicleCatalogApi.modelProfile(ids.makeId, ids.modelId, {
        modelName: next.model,
        year: yearParam,
        generationId: next.generationId || undefined,
      })
    ).data;

    next = { ...next, ...matchFromProfile(next, baseProfile) };

    const refined = (
      await vehicleCatalogApi.modelProfile(ids.makeId, ids.modelId, {
        modelName: next.model,
        year: yearParam,
        generationId: next.generationId || undefined,
        categoryId: next.bodyTypeId || undefined,
        categoryName: next.bodyTypeId ? undefined : next.bodyType || undefined,
        fuelTypeId: next.fuelTypeId || undefined,
        gearId: next.drivetrainId || undefined,
        transmissionId: next.transmissionId || undefined,
      })
    ).data;

    next = { ...next, ...matchFromProfile(next, refined) };
  } catch {
    // Keep make/model ids even if profile hydrate fails
  }

  return next;
}
