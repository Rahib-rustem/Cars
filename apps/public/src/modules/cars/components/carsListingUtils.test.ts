import { describe, expect, it } from 'vitest';
import { buildCarsApiQuery, listingFilterKey } from './carsListingUtils';

describe('buildCarsApiQuery', () => {
  it('converts liter-scale engine filters to cc before calling the API', () => {
    expect(
      buildCarsApiQuery({ engineSizeMin: '1.6', engineSizeMax: '3' }, 0),
    ).toBe(
      'engineSizeMin=1600&engineSizeMax=3000&page=0&size=12&sort=createdAt%2Cdesc',
    );
  });

  it('keeps sm³ engine filters as integers', () => {
    expect(buildCarsApiQuery({ engineSizeMin: '1600', engineSizeMax: '3000' }, 0)).toBe(
      'engineSizeMin=1600&engineSizeMax=3000&page=0&size=12&sort=createdAt%2Cdesc',
    );
  });

  it('splits extras into repeated query keys', () => {
    const q = new URLSearchParams(buildCarsApiQuery({ extras: 'ABS,Kondisioner' }, 0));
    expect(q.getAll('extras')).toEqual(['ABS', 'Kondisioner']);
  });
});

describe('listingFilterKey', () => {
  it('normalizes liter engine values so 1.6 and 1600 share a cache key', () => {
    expect(listingFilterKey({ engineSizeMin: '1.6' })).toBe('engineSizeMin=1600');
    expect(listingFilterKey({ engineSizeMin: '1600' })).toBe('engineSizeMin=1600');
  });
});
