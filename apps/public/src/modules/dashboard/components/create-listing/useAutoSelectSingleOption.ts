'use client';

import { useEffect } from 'react';
import type { FuelType, Transmission, VehicleMeta, VehicleModelProfile } from '@cars/types';
import type { ListingFormState } from './listingFormSchema';
import { resetVehicleCascadeFields } from './listingFormSchema';
import { mapTurboFuelName, mapTurboTransmissionName } from './turboCatalogMappers';
import type { VehicleFieldId } from './vehicleSelectionFlow';
import { isVehicleFieldComplete } from './vehicleSelectionFlow';

/** Pause so the single option grid is visible before highlighting. */
const SELECT_DELAY_MS = 280;
/** Pause on the highlighted option so the user can read what was chosen. */
const ADVANCE_DELAY_MS = 520;

interface Params {
  activeField: VehicleFieldId | 'complete';
  form: ListingFormState;
  profile: VehicleModelProfile | null;
  meta: VehicleMeta | null;
  yearOptions: number[];
  hasCascade: boolean;
  onChange: (patch: Partial<ListingFormState>) => void;
  /** Confirm the active field so it collapses to the selected row above. */
  finishSelection: () => void;
}

/**
 * When a grid has exactly one option, select it and advance — slowly enough
 * that the user can see the highlight before the step collapses.
 * Visual choice steps (make, body type, generation, color) are never auto-selected.
 */
export function useAutoSelectSingleOption({
  activeField,
  form,
  profile,
  meta,
  yearOptions,
  hasCascade,
  onChange,
  finishSelection,
}: Params) {
  useEffect(() => {
    if (activeField === 'complete') return;

    let selectTimer: ReturnType<typeof setTimeout> | undefined;
    let advanceTimer: ReturnType<typeof setTimeout> | undefined;

    function selectAndAdvance(apply: () => void, complete: boolean) {
      if (!complete) {
        selectTimer = setTimeout(apply, SELECT_DELAY_MS);
        return;
      }
      advanceTimer = setTimeout(finishSelection, ADVANCE_DELAY_MS);
    }

    switch (activeField) {
      case 'year': {
        if (yearOptions.length !== 1) break;
        const year = String(yearOptions[0]);
        selectAndAdvance(
          () => onChange({ year, ...resetVehicleCascadeFields() }),
          isVehicleFieldComplete('year', form) && form.year === year,
        );
        break;
      }
      case 'fuelType': {
        const fuels = profile?.fuelTypes ?? meta?.fuelTypes ?? [];
        if (fuels.length !== 1) break;
        const opt = fuels[0];
        selectAndAdvance(
          () =>
            onChange({
              fuelTypeId: opt.id,
              fuelType: mapTurboFuelName(opt.name),
              drivetrainId: '',
              drivetrain: '',
              transmissionId: '',
              modificationId: '',
              transmission: '',
              engineSize: '',
              horsepower: '',
            }),
          isVehicleFieldComplete('fuelType', form) && form.fuelTypeId === opt.id,
        );
        break;
      }
      case 'drivetrain': {
        const gears = profile?.gears ?? meta?.gears ?? [];
        if (gears.length !== 1) break;
        const opt = gears[0];
        selectAndAdvance(
          () =>
            onChange({
              drivetrainId: opt.id,
              drivetrain: opt.name,
              transmissionId: '',
              modificationId: '',
              transmission: '',
            }),
          isVehicleFieldComplete('drivetrain', form) && form.drivetrainId === opt.id,
        );
        break;
      }
      case 'transmission': {
        const transmissions = profile?.transmissions ?? meta?.transmissions ?? [];
        if (transmissions.length !== 1) break;
        const opt = transmissions[0];
        selectAndAdvance(
          () =>
            onChange({
              transmissionId: opt.id,
              transmission: mapTurboTransmissionName(opt.name),
              modificationId: '',
              engineSize: '',
              horsepower: '',
            }),
          isVehicleFieldComplete('transmission', form) && form.transmissionId === opt.id,
        );
        break;
      }
      case 'modification': {
        if (!hasCascade) break;
        const mods = profile?.modifications ?? [];
        if (mods.length !== 1) break;
        const mod = mods[0];
        selectAndAdvance(
          () =>
            onChange({
              modificationId: mod.id,
              fuelTypeId: mod.fuelTypeId || form.fuelTypeId,
              fuelType: (mod.fuelType as FuelType) || form.fuelType,
              drivetrainId: mod.gearId || form.drivetrainId,
              drivetrain: mod.gearName || form.drivetrain,
              transmissionId: mod.transmissionId || form.transmissionId,
              transmission: (mod.transmission as Transmission) || form.transmission,
              engineSize: mod.engineCapacityLiters != null ? String(mod.engineCapacityLiters) : form.engineSize,
              horsepower: mod.powerHp != null ? String(mod.powerHp) : form.horsepower,
              seats: mod.seats != null ? String(mod.seats) : form.seats,
              doors: mod.doors != null ? String(mod.doors) : form.doors,
            }),
          isVehicleFieldComplete('modification', form) && form.modificationId === mod.id,
        );
        break;
      }
      case 'seats': {
        const seatOptions = profile?.seats?.length ? profile.seats : [];
        if (seatOptions.length !== 1) break;
        const seats = String(seatOptions[0]);
        selectAndAdvance(
          () => onChange({ seats }),
          isVehicleFieldComplete('seats', form) && form.seats === seats,
        );
        break;
      }
      case 'market': {
        const markets = meta?.markets ?? [];
        if (markets.length !== 1) break;
        const opt = markets[0];
        selectAndAdvance(
          () => onChange({ marketId: opt.id, marketName: opt.name }),
          isVehicleFieldComplete('market', form) && form.marketId === opt.id,
        );
        break;
      }
      // Visual choice steps — never auto-select: make, bodyType, generation, color
      default:
        break;
    }

    return () => {
      if (selectTimer) clearTimeout(selectTimer);
      if (advanceTimer) clearTimeout(advanceTimer);
    };
  }, [
    activeField,
    form,
    profile,
    meta,
    yearOptions,
    hasCascade,
    onChange,
    finishSelection,
  ]);
}
