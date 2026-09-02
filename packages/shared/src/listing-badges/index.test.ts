import { describe, expect, it } from 'vitest';
import {
  activeListingBadgeKeys,
  isOfficialBadgeActive,
  isOfficialByOrderListing,
  isOrderBadgeActive,
  isSalonBadgeActive,
} from './index';

describe('listing chip identity — mutually exclusive Rəsmi / Salon / Sifarişlə', () => {
  it('shows Rəsmi and hides Salon and Sifarişlə on an official in-stock listing', () => {
    const car = { isOfficial: true, dealerVerified: true, availableByOrder: false };

    expect(isOfficialBadgeActive(car)).toBe(true);
    expect(isOfficialByOrderListing(car)).toBe(false);
    expect(isSalonBadgeActive(car)).toBe(false);
    expect(isOrderBadgeActive(car)).toBe(false);
    expect(activeListingBadgeKeys(car)).toEqual(['isOfficial']);
  });

  it('keeps Rəsmi even when dealerVerified is missing — official is not salon-verified', () => {
    const car = { isOfficial: true, availableByOrder: false };

    expect(isOfficialBadgeActive(car)).toBe(true);
    expect(isSalonBadgeActive(car)).toBe(false);
    expect(activeListingBadgeKeys(car)).toEqual(['isOfficial']);
  });

  it('shows Sifarişlə (not Rəsmi or Salon) when an official dealer lists by order', () => {
    const car = { isOfficial: true, dealerVerified: true, availableByOrder: true };

    expect(isOfficialBadgeActive(car)).toBe(false);
    expect(isOfficialByOrderListing(car)).toBe(true);
    expect(isOrderBadgeActive(car)).toBe(true);
    expect(isSalonBadgeActive(car)).toBe(false);
    expect(activeListingBadgeKeys(car)).toEqual(['availableByOrder']);
  });

  it('still treats official+by-order as dealer-card identity when dealerVerified is absent', () => {
    const car = { isOfficial: true, availableByOrder: true };

    expect(isOfficialByOrderListing(car)).toBe(true);
    expect(isOfficialBadgeActive(car)).toBe(false);
    expect(activeListingBadgeKeys(car)).toEqual(['availableByOrder']);
  });

  it('still shows Sifarişlə for a non-official importer/order listing', () => {
    const car = { isOfficial: false, dealerVerified: false, availableByOrder: true };

    expect(isOfficialBadgeActive(car)).toBe(false);
    expect(isOfficialByOrderListing(car)).toBe(false);
    expect(isOrderBadgeActive(car)).toBe(true);
    expect(isSalonBadgeActive(car)).toBe(false);
    expect(activeListingBadgeKeys(car)).toEqual(['availableByOrder']);
  });

  it('hides Salon on a verified showroom by-order listing', () => {
    const car = { isOfficial: false, dealerVerified: true, availableByOrder: true };

    expect(isSalonBadgeActive(car)).toBe(false);
    expect(activeListingBadgeKeys(car)).toEqual(['availableByOrder']);
  });

  it('shows Salon for a live dealer in-stock listing that is neither official nor by-order', () => {
    const car = { isOfficial: false, hasShowroom: true, availableByOrder: false };

    expect(isSalonBadgeActive(car)).toBe(true);
    expect(activeListingBadgeKeys(car)).toEqual(['hasShowroom']);
  });

  it('hides Salon when the dealer is verified but the listing has no showroom flag', () => {
    const car = { isOfficial: false, dealerVerified: true, hasShowroom: false, availableByOrder: false };

    expect(isSalonBadgeActive(car)).toBe(false);
    expect(activeListingBadgeKeys(car)).toEqual([]);
  });

  it('shows no identity chip for a private seller', () => {
    const car = { isOfficial: false, dealerVerified: false, availableByOrder: false };

    expect(isOfficialBadgeActive(car)).toBe(false);
    expect(isOfficialByOrderListing(car)).toBe(false);
    expect(isSalonBadgeActive(car)).toBe(false);
    expect(isOrderBadgeActive(car)).toBe(false);
    expect(activeListingBadgeKeys(car)).toEqual([]);
  });

  it('treats empty / undefined flags as a private listing', () => {
    expect(activeListingBadgeKeys({})).toEqual([]);
    expect(isOfficialBadgeActive({})).toBe(false);
    expect(isOfficialByOrderListing({})).toBe(false);
    expect(isSalonBadgeActive({})).toBe(false);
    expect(isOrderBadgeActive({})).toBe(false);
  });
});

describe('orthogonal chips (Qəzalı and features)', () => {
  it('keeps forParts next to Rəsmi on an official in-stock listing', () => {
    const car = { isOfficial: true, dealerVerified: true, forParts: true };

    expect(activeListingBadgeKeys(car)).toEqual(['isOfficial', 'forParts']);
  });

  it('keeps forParts next to Sifarişlə on an official by-order listing — never Rəsmi', () => {
    const car = {
      isOfficial: true,
      dealerVerified: true,
      availableByOrder: true,
      forParts: true,
    };

    expect(isOfficialBadgeActive(car)).toBe(false);
    expect(activeListingBadgeKeys(car)).toEqual(['availableByOrder', 'forParts']);
  });

  it('keeps VIN / credit / barter independent of identity chips', () => {
    const car = {
      isOfficial: true,
      vinVerified: true,
      creditAvailable: true,
      barterPossible: true,
    };

    expect(activeListingBadgeKeys(car)).toEqual([
      'isOfficial',
      'vinVerified',
      'barterPossible',
      'creditAvailable',
    ]);
  });
});
