import { describe, expect, it } from 'vitest';
import type { VehicleModification } from '@cars/types';
import { modificationSeatChoices, seatsAfterModificationPick } from './modificationSeats';

// Source form parity (2026-10-24): the source offers some modifications with more than one seat
// count (Palisade 3.5: 7 or 8) and makes the seller pick.
const mod = (over: Partial<VehicleModification>): VehicleModification => ({ id: 'm', label: 'm', ...over });

describe('modificationSeatChoices', () => {
  it('lists every seat count the source offers for the modification', () => {
    expect(modificationSeatChoices(mod({ seats: 7, seatsOptions: [7, 8] }))).toEqual([7, 8]);
  });
  it('falls back to the single seats value for older catalog rows', () => {
    expect(modificationSeatChoices(mod({ seats: 5 }))).toEqual([5]);
  });
  it('is empty without a modification or any seat data', () => {
    expect(modificationSeatChoices(undefined)).toEqual([]);
    expect(modificationSeatChoices(mod({}))).toEqual([]);
  });
});

describe('seatsAfterModificationPick', () => {
  it('fills in the only choice', () => {
    expect(seatsAfterModificationPick(mod({ seats: 8, seatsOptions: [8] }), '')).toBe('8');
  });
  it('leaves seats empty when the source offers several — the seller picks, nothing is guessed', () => {
    expect(seatsAfterModificationPick(mod({ seats: 7, seatsOptions: [7, 8] }), '5')).toBe('');
  });
  it('keeps the current entry when the modification has no seat data', () => {
    expect(seatsAfterModificationPick(mod({}), '5')).toBe('5');
  });
});
