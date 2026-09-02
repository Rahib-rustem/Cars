import { describe, expect, it } from 'vitest';

import {
  LISTINGS_FILTER_PARAMS,
  LISTINGS_SORT_OPTIONS,
  listingsApiContract,
} from './listingsApiContract';
import {
  PUBLIC_ORDER_LISTINGS_ENABLED,
  PUBLIC_SHOWROOM_PROGRAM_ENABLED,
} from '../product/flags';

/** Mirrors apps/public carFilterUtils.ts FILTER_KEYS (excluding page + sort is ok in URL). */
const WEB_FILTER_KEYS = [
  'id',
  'make',
  'model',
  'yearMin',
  'yearMax',
  'priceMin',
  'priceMax',
  'mileageMin',
  'mileageMax',
  'fuelType',
  'transmission',
  'condition',
  'bodyType',
  'location',
  'availableByOrder',
  'creditAvailable',
  'barterPossible',
  'color',
  'drivetrain',
  'engineSizeMin',
  'engineSizeMax',
  'horsepowerMin',
  'horsepowerMax',
  'seats',
  'marketId',
  'sellerType',
  'extras',
  'hasHit',
  'painted',
  'forParts',
  'vinVerified',
  'doors',
  'sort',
] as const;

const WEB_DEFAULT_PAGE_SIZE = 12;

describe('listings API contract parity (web)', () => {
  it('web filter keys match contract filter params (+ sort for URL only)', () => {
    const webParams = WEB_FILTER_KEYS.filter((k) => k !== 'sort');
    expect([...webParams].sort()).toEqual([...LISTINGS_FILTER_PARAMS].sort());
  });

  it('web default page size matches contract', () => {
    expect(WEB_DEFAULT_PAGE_SIZE).toBe(listingsApiContract.pagination.webDefaultPageSize);
  });

  it('web default sort is in contract sort options', () => {
    expect(LISTINGS_SORT_OPTIONS).toContain('createdAt,desc');
  });

  it('product flags match contract (compile-time gates)', () => {
    expect(PUBLIC_SHOWROOM_PROGRAM_ENABLED).toBe(
      listingsApiContract.productFlags.PUBLIC_SHOWROOM_PROGRAM_ENABLED,
    );
    expect(PUBLIC_ORDER_LISTINGS_ENABLED).toBe(
      listingsApiContract.productFlags.PUBLIC_ORDER_LISTINGS_ENABLED,
    );
  });
});
