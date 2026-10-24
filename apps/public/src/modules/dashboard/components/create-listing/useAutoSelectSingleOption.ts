'use client';

import { useEffect, useRef } from 'react';
import type { FuelType, Transmission, VehicleModelProfile, VehicleOption } from '@cars/types';
import type { ListingFormState } from './listingFormSchema';
import { resetVehicleCascadeFields } from './listingFormSchema';
import { mapCatalogFuelName, mapCatalogTransmissionName } from './catalogMappers';
import { isVehicleFieldComplete } from './vehicleSelectionFlow';
import { modificationSeatChoices, seatsAfterModificationPick } from './modificationSeats';

/** Pause so the user sees the section / scroll before the chip selects. */
const AUTO_SELECT_DELAY_MS = 480;

interface Params {
  form: ListingFormState;
  profile: VehicleModelProfile | null;
  yearOptions: number[];
  bodyCategories: VehicleOption[];
  hasCascade: boolean;
  /** Freezes auto-select while true (see CreateListingView's cascadePaused) —
   * read at fire time, not schedule time, so pausing after a timer was
   * already scheduled still cancels its effect, and resuming lets the very
   * next tick apply normally without needing its own field change. */
  paused?: boolean;
  onChange: (patch: Partial<ListingFormState>) => void;
}

/**
 * Auto-fill the next unlocked step when it has exactly one option.
 * Applies one field at a time (with delay) so selection feels sequential.
 * Color and market stay manual.
 */
export function useAutoSelectSingleOption({
  form,
  profile,
  yearOptions,
  bodyCategories,
  hasCascade,
  paused = false,
  onChange,
}: Params) {
  const onChangeRef = useRef(onChange);
  const formRef = useRef(form);
  const pausedRef = useRef(paused);
  onChangeRef.current = onChange;
  formRef.current = form;
  pausedRef.current = paused;

  useEffect(() => {
    if (!formRef.current.modelId) return;

    const timer = window.setTimeout(() => {
      if (pausedRef.current) return;
      const patch = nextSingleAutoSelect({
        form: formRef.current,
        profile,
        yearOptions,
        bodyCategories,
        hasCascade,
      });
      if (patch) onChangeRef.current(patch);
    }, AUTO_SELECT_DELAY_MS);

    return () => window.clearTimeout(timer);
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
    yearOptions,
    bodyCategories,
    hasCascade,
  ]);
}

function nextSingleAutoSelect({
  form,
  profile,
  yearOptions,
  bodyCategories,
  hasCascade,
}: {
  form: ListingFormState;
  profile: VehicleModelProfile | null;
  yearOptions: number[];
  bodyCategories: VehicleOption[];
  hasCascade: boolean;
}): Partial<ListingFormState> | null {
  // Year unlocks after model — may auto-fill.
  if (yearOptions.length === 1 && !isVehicleFieldComplete('year', form)) {
    return { year: String(yearOptions[0]), ...resetVehicleCascadeFields() };
  }

  if (!form.year) return null;

  // Body type — auto only when the ONE category comes from real catalog
  // generation data (hasCascade). For a model with no generation data,
  // bodyCategories falls back to vehicle-model-specs.json's own one-best-guess
  // category (or the global list) — the external reference marketplace this
  // UX matches never silently narrows that for the user, so neither do we
  // (confirmed bug case: Mercedes AMG One auto-picked "Coupe" from a single
  // legacy-spec guess the user never chose).
  if (hasCascade && bodyCategories.length === 1 && !isVehicleFieldComplete('bodyType', form)) {
    const opt = bodyCategories[0];
    return {
      bodyType: opt.name,
      bodyTypeId: opt.id,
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
      color: '',
    };
  }

  if (!form.bodyTypeId && !form.bodyType) return null;

  if (hasCascade) {
    const generations = profile?.generations ?? [];
    if (generations.length === 1 && !isVehicleFieldComplete('generation', form)) {
      const gen = generations[0];
      const label = [gen.yearsLabel, gen.name].filter(Boolean).join(', ');
      return {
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
      };
    }

    if (!form.generationId) return null;

    const fuels = profile?.fuelTypes ?? [];
    if (fuels.length === 1 && !isVehicleFieldComplete('fuelType', form)) {
      const opt = fuels[0];
      return {
        fuelTypeId: opt.id,
        fuelType: mapCatalogFuelName(opt.name),
        drivetrainId: '',
        drivetrain: '',
        transmissionId: '',
        modificationId: '',
        transmission: '',
        engineSize: '',
        horsepower: '',
      };
    }

    if (!form.fuelTypeId) return null;

    const gears = profile?.gears ?? [];
    if (gears.length === 1 && !isVehicleFieldComplete('drivetrain', form)) {
      const opt = gears[0];
      return {
        drivetrainId: opt.id,
        drivetrain: opt.name,
        transmissionId: '',
        modificationId: '',
        transmission: '',
      };
    }

    if (!form.drivetrainId) return null;

    const transmissions = profile?.transmissions ?? [];
    if (transmissions.length === 1 && !isVehicleFieldComplete('transmission', form)) {
      const opt = transmissions[0];
      return {
        transmissionId: opt.id,
        transmission: mapCatalogTransmissionName(opt.name),
        modificationId: '',
        engineSize: '',
        horsepower: '',
      };
    }

    if (!form.transmissionId) return null;

    const mods = profile?.modifications ?? [];
    if (mods.length === 1 && !isVehicleFieldComplete('modification', form)) {
      const mod = mods[0];
      return {
        modificationId: mod.id,
        fuelTypeId: mod.fuelTypeId || form.fuelTypeId,
        fuelType: (mod.fuelType as FuelType) || form.fuelType,
        drivetrainId: mod.gearId || form.drivetrainId,
        drivetrain: mod.gearName || form.drivetrain,
        transmissionId: mod.transmissionId || form.transmissionId,
        transmission: (mod.transmission as Transmission) || form.transmission,
        engineSize: mod.engineCapacityLiters != null ? String(mod.engineCapacityLiters) : form.engineSize,
        horsepower: mod.powerHp != null ? String(mod.powerHp) : form.horsepower,
        seats: seatsAfterModificationPick(mod, form.seats),
        doors: mod.doors != null ? String(mod.doors) : form.doors,
      };
    }

    const modsReady = mods.length === 0 || Boolean(form.modificationId);
    if (!form.fuelTypeId || !form.drivetrainId || !form.transmissionId || !modsReady) {
      return null;
    }
  } else if (!form.fuelType || !form.transmission) {
    return null;
  }

  // Seats after color. Market is never auto-selected. Only for real catalog
  // generation data (hasCascade) — profile.seats for a no-generation model is
  // the same one-best-guess legacy source as bodyCategories above, so it gets
  // the same "never auto-pick from a guess" treatment.
  if (!form.color.trim()) return null;

  // with a modification chosen: its own seat counts (the source's), else the step's union
  const chosenMod = (profile?.modifications ?? []).find((m) => m.id === form.modificationId);
  const modSeats = modificationSeatChoices(chosenMod);
  const seatOptions = hasCascade ? (modSeats.length ? modSeats : profile?.seats ?? []) : [];
  if (seatOptions.length === 1 && !isVehicleFieldComplete('seats', form)) {
    return { seats: String(seatOptions[0]) };
  }

  return null;
}
