import type { VehicleModification } from '@cars/types';

/**
 * Seat counts the seller can pick once a modification is chosen — exactly what the source's form
 * offers for it (Palisade 3.5: 7 or 8). Older catalog rows carry only `seats` → that one value.
 */
export function modificationSeatChoices(mod: VehicleModification | undefined | null): number[] {
  if (!mod) return [];
  if (mod.seatsOptions && mod.seatsOptions.length > 0) return mod.seatsOptions;
  return mod.seats != null ? [mod.seats] : [];
}

/**
 * `seats` after picking a modification: its only choice is filled in; with several choices the
 * field is left empty so the seller picks one (as on the source) instead of us guessing the first;
 * without any catalog value the current entry is kept.
 */
export function seatsAfterModificationPick(mod: VehicleModification, currentSeats: string): string {
  const choices = modificationSeatChoices(mod);
  if (choices.length === 1) return String(choices[0]);
  if (choices.length > 1) return '';
  return currentSeats;
}
