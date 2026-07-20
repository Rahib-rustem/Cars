'use client';

import { useEffect, useRef } from 'react';
import type { FuelType, Transmission, VehicleMeta, VehicleModelProfile } from '@cars/types';
import type { ListingFormState } from './listingFormSchema';
import { resetVehicleCascadeFields } from './listingFormSchema';
import { mapTurboFuelName, mapTurboTransmissionName } from './turboCatalogMappers';
import { isVehicleFieldComplete } from './vehicleSelectionFlow';

interface Params {
  form: ListingFormState;
  profile: VehicleModelProfile | null;
  meta: VehicleMeta | null;
  yearOptions: number[];
  hasCascade: boolean;
  onChange: (patch: Partial<ListingFormState>) => void;
}

/**
 * Auto-fill only the currently unlocked step when it has exactly one option.
 * Body and color stay manual; generation auto-selects when there is only one.
 */
export function useAutoSelectSingleOption({
  form,
  profile,
  meta,
  yearOptions,
  hasCascade,
  onChange,
}: Params) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!form.modelId) return;

    let next: ListingFormState = { ...form };
    const patch: Partial<ListingFormState> = {};

    function apply(partial: Partial<ListingFormState>) {
      Object.assign(patch, partial);
      next = { ...next, ...partial };
    }

    // Year unlocks after model — may auto-fill. Stops here (body is manual).
    if (yearOptions.length === 1 && !isVehicleFieldComplete('year', next)) {
      apply({ year: String(yearOptions[0]), ...resetVehicleCascadeFields() });
      onChangeRef.current(patch);
      return;
    }

    if (!next.year) return;
    if (!next.bodyTypeId && !next.bodyType) return;

    if (hasCascade) {
      const generations = profile?.generations ?? [];
      if (generations.length === 1 && !isVehicleFieldComplete('generation', next)) {
        const gen = generations[0];
        const label = [gen.yearsLabel, gen.name].filter(Boolean).join(', ');
        apply({
          generationId: gen.id,
          generationName: label,
          fuelTypeId: '',
          drivetrainId: '',
          drivetrain: '',
          transmissionId: '',
          modificationId: '',
          fuelType: '',
          transmission: '',
          engineSize: '',
          horsepower: '',
        });
      }

      if (!next.generationId) {
        if (Object.keys(patch).length) onChangeRef.current(patch);
        return;
      }

      const fuels = profile?.fuelTypes ?? [];
      if (fuels.length === 1 && !isVehicleFieldComplete('fuelType', next)) {
        const opt = fuels[0];
        apply({
          fuelTypeId: opt.id,
          fuelType: mapTurboFuelName(opt.name),
          drivetrainId: '',
          drivetrain: '',
          transmissionId: '',
          modificationId: '',
          transmission: '',
          engineSize: '',
          horsepower: '',
        });
      }

      const gears = profile?.gears ?? [];
      if (next.fuelTypeId && gears.length === 1 && !isVehicleFieldComplete('drivetrain', next)) {
        const opt = gears[0];
        apply({
          drivetrainId: opt.id,
          drivetrain: opt.name,
          transmissionId: '',
          modificationId: '',
          transmission: '',
        });
      }

      const transmissions = profile?.transmissions ?? [];
      if (next.drivetrainId && transmissions.length === 1 && !isVehicleFieldComplete('transmission', next)) {
        const opt = transmissions[0];
        apply({
          transmissionId: opt.id,
          transmission: mapTurboTransmissionName(opt.name),
          modificationId: '',
          engineSize: '',
          horsepower: '',
        });
      }

      const mods = profile?.modifications ?? [];
      if (
        next.transmissionId
        && mods.length === 1
        && !isVehicleFieldComplete('modification', next)
      ) {
        const mod = mods[0];
        apply({
          modificationId: mod.id,
          fuelTypeId: mod.fuelTypeId || next.fuelTypeId,
          fuelType: (mod.fuelType as FuelType) || next.fuelType,
          drivetrainId: mod.gearId || next.drivetrainId,
          drivetrain: mod.gearName || next.drivetrain,
          transmissionId: mod.transmissionId || next.transmissionId,
          transmission: (mod.transmission as Transmission) || next.transmission,
          engineSize: mod.engineCapacityLiters != null ? String(mod.engineCapacityLiters) : next.engineSize,
          horsepower: mod.powerHp != null ? String(mod.powerHp) : next.horsepower,
          seats: mod.seats != null ? String(mod.seats) : next.seats,
          doors: mod.doors != null ? String(mod.doors) : next.doors,
        });
      }

      const modsReady = mods.length === 0 || Boolean(next.modificationId);
      if (!next.fuelTypeId || !next.drivetrainId || !next.transmissionId || !modsReady) {
        if (Object.keys(patch).length) onChangeRef.current(patch);
        return;
      }
    } else if (!next.fuelType || !next.transmission) {
      // Engine specs are manual for non-cascade.
      return;
    }

    // Seats after color. Market is never auto-selected — user scrolls to Bazar after color.
    if (!next.color.trim()) {
      if (Object.keys(patch).length) onChangeRef.current(patch);
      return;
    }

    const seatOptions = profile?.seats?.length ? profile.seats : [];
    if (seatOptions.length === 1 && !isVehicleFieldComplete('seats', next)) {
      apply({ seats: String(seatOptions[0]) });
    }

    if (Object.keys(patch).length === 0) return;
    onChangeRef.current(patch);
  }, [
    form.modelId,
    form.year,
    form.bodyType,
    form.bodyTypeId,
    form.generationId,
    form.fuelTypeId,
    form.drivetrainId,
    form.transmissionId,
    form.modificationId,
    form.fuelType,
    form.transmission,
    form.color,
    form.seats,
    profile,
    meta,
    yearOptions,
    hasCascade,
  ]);
}
