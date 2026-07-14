'use client';

import { useEffect } from 'react';
import type { FuelType, Transmission, VehicleModelProfile } from '@cars/types';
import type { ListingFormState } from './listingFormSchema';
import { mapTurboFuelName, mapTurboTransmissionName } from './turboCatalogMappers';
import type { VehicleFieldId } from './vehicleSelectionFlow';
import { isVehicleFieldComplete } from './vehicleSelectionFlow';

interface Params {
  activeField: VehicleFieldId | 'complete';
  celebrating: boolean;
  form: ListingFormState;
  profile: VehicleModelProfile | null;
  hasCascade: boolean;
  onChange: (patch: Partial<ListingFormState>) => void;
}

/** When a step has exactly one option, pre-select it (turbo.az default) without advancing. */
export function useAutoSelectSingleOption({
  activeField,
  celebrating,
  form,
  profile,
  hasCascade,
  onChange,
}: Params) {
  useEffect(() => {
    if (activeField === 'complete' || celebrating) return;

    switch (activeField) {
      case 'bodyType': {
        const categories = profile?.categories ?? [];
        if (categories.length === 1 && !isVehicleFieldComplete('bodyType', form)) {
          const cat = categories[0];
          onChange({
            bodyType: cat.name,
            bodyTypeId: cat.id,
            generationId: '',
            generationName: '',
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
        break;
      }
      case 'generation': {
        const generations = profile?.generations ?? [];
        if (!hasCascade || generations.length === 0) break;
        if (generations.length === 1 && !isVehicleFieldComplete('generation', form)) {
          const gen = generations[0];
          const label = [gen.yearsLabel, gen.name].filter(Boolean).join(', ');
          onChange({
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
        break;
      }
      case 'fuelType': {
        const fuels = profile?.fuelTypes ?? [];
        if (fuels.length === 1 && !isVehicleFieldComplete('fuelType', form)) {
          const opt = fuels[0];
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
          });
        }
        break;
      }
      case 'drivetrain': {
        const gears = profile?.gears ?? [];
        if (gears.length === 1 && !isVehicleFieldComplete('drivetrain', form)) {
          const opt = gears[0];
          onChange({
            drivetrainId: opt.id,
            drivetrain: opt.name,
            transmissionId: '',
            modificationId: '',
            transmission: '',
          });
        }
        break;
      }
      case 'transmission': {
        const transmissions = profile?.transmissions ?? [];
        if (transmissions.length === 1 && !isVehicleFieldComplete('transmission', form)) {
          const opt = transmissions[0];
          onChange({
            transmissionId: opt.id,
            transmission: mapTurboTransmissionName(opt.name),
            modificationId: '',
            engineSize: '',
            horsepower: '',
          });
        }
        break;
      }
      case 'modification': {
        const mods = profile?.modifications ?? [];
        if (mods.length === 1 && !isVehicleFieldComplete('modification', form)) {
          const mod = mods[0];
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
          });
        }
        break;
      }
      case 'seats': {
        const seatOptions = profile?.seats?.length ? profile.seats : [];
        if (seatOptions.length === 1 && !isVehicleFieldComplete('seats', form)) {
          onChange({ seats: String(seatOptions[0]) });
        }
        break;
      }
      default:
        break;
    }
  }, [
    activeField,
    celebrating,
    form,
    profile,
    hasCascade,
    onChange,
  ]);
}
