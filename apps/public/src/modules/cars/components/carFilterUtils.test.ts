import { describe, expect, it } from 'vitest';
import {
  applyAvailabilityFilter,
  buildSearchParams,
  catalogQuerySeoPolicy,
  colorOptionsWithSelected,
  countAdvancedFilters,
  ensureSelectedOption,
  extrasOptionsWithSelected,
  isExtraSelected,
  normalizeEngineSizeCc,
  recordFromSearchParams,
  resolveFilterHref,
  toggleExtraOption,
} from './carFilterUtils';

describe('resolveFilterHref', () => {
  it('routes make + model to the model hub', () => {
    expect(resolveFilterHref('/elanlar', { make: 'BMW', model: '320' })).toBe(
      '/elanlar/marka/bmw/320',
    );
  });

  it('routes make only to the make hub', () => {
    expect(resolveFilterHref('/elanlar', { make: 'BMW' })).toBe('/elanlar/marka/bmw');
  });

  it('routes location only to the city hub', () => {
    expect(resolveFilterHref('/elanlar', { location: 'Bakı' })).toBe('/elanlar/sheher/baki');
  });

  it('routes an exact single-year make + model range to the year hub', () => {
    expect(
      resolveFilterHref('/elanlar', {
        make: 'BMW',
        model: '320',
        yearMin: '2009',
        yearMax: '2009',
      }),
    ).toBe('/elanlar/marka/bmw/320/2009');
  });

  it('does not route to the year hub when yearMin and yearMax differ (a real range, not one year)', () => {
    expect(
      resolveFilterHref('/elanlar', {
        make: 'BMW',
        model: '320',
        yearMin: '2005',
        yearMax: '2010',
      }),
    ).toBe('/elanlar?make=BMW&model=320&yearMin=2005&yearMax=2010');
  });

  it('does not route to the year hub when an extra filter key is present', () => {
    expect(
      resolveFilterHref('/elanlar', {
        make: 'BMW',
        model: '320',
        yearMin: '2009',
        yearMax: '2009',
        fuelType: 'Benzin',
      }),
    ).toBe('/elanlar?make=BMW&model=320&yearMin=2009&yearMax=2009&fuelType=Benzin');
  });

  it('does not route to the year hub when model is missing', () => {
    expect(
      resolveFilterHref('/elanlar', { make: 'BMW', yearMin: '2009', yearMax: '2009' }),
    ).toBe('/elanlar?make=BMW&yearMin=2009&yearMax=2009');
  });

  it('is not hub-eligible outside / and /elanlar', () => {
    expect(
      resolveFilterHref('/some-other-path', {
        make: 'BMW',
        model: '320',
        yearMin: '2009',
        yearMax: '2009',
      }),
    ).toBe('/some-other-path?make=BMW&model=320&yearMin=2009&yearMax=2009');
  });
});

describe('catalogQuerySeoPolicy', () => {
  it('is indexable and canonical to the default path with no filters', () => {
    expect(catalogQuerySeoPolicy({}, '/elanlar')).toEqual({
      canonicalPath: '/elanlar',
      index: true,
    });
  });

  it('canonicalizes an exact single-year make + model combo to the year hub, indexable', () => {
    expect(
      catalogQuerySeoPolicy(
        { make: 'BMW', model: '320', yearMin: '2009', yearMax: '2009' },
        '/elanlar',
      ),
    ).toEqual({ canonicalPath: '/elanlar/marka/bmw/320/2009', index: true });
  });

  it('falls back to non-indexable default path for a real year range', () => {
    expect(
      catalogQuerySeoPolicy(
        { make: 'BMW', model: '320', yearMin: '2005', yearMax: '2010' },
        '/elanlar',
      ),
    ).toEqual({ canonicalPath: '/elanlar', index: false });
  });

  it('falls back to non-indexable default path when an extra filter key is present', () => {
    expect(
      catalogQuerySeoPolicy(
        { make: 'BMW', model: '320', yearMin: '2009', yearMax: '2009', transmission: 'Avtomat' },
        '/elanlar',
      ),
    ).toEqual({ canonicalPath: '/elanlar', index: false });
  });

  it('canonicalizes make + model (no year) to the model hub, indexable', () => {
    expect(catalogQuerySeoPolicy({ make: 'BMW', model: '320' }, '/elanlar')).toEqual({
      canonicalPath: '/elanlar/marka/bmw/320',
      index: true,
    });
  });

  it('ignores the page param when deciding hub eligibility', () => {
    expect(
      catalogQuerySeoPolicy(
        { make: 'BMW', model: '320', yearMin: '2009', yearMax: '2009', page: '2' },
        '/elanlar',
      ),
    ).toEqual({ canonicalPath: '/elanlar/marka/bmw/320/2009', index: true });
  });
});

describe('applyAvailabilityFilter', () => {
  it('sets Satışdadır as availableByOrder=false and Hamısı omits the key', () => {
    expect(applyAvailabilityFilter({ make: 'Ford' }, 'false')).toEqual({
      make: 'Ford',
      availableByOrder: 'false',
    });
    expect(applyAvailabilityFilter({ make: 'Ford', availableByOrder: 'true' }, '')).toEqual({
      make: 'Ford',
    });
  });
});

describe('recordFromSearchParams', () => {
  it('collects repeated extras keys into an array', () => {
    expect(
      recordFromSearchParams(
        new URLSearchParams('extras=ABS&extras=Lyuk&make=Ford').entries(),
      ),
    ).toEqual({ extras: ['ABS', 'Lyuk'], make: 'Ford' });
  });
});

describe('countAdvancedFilters', () => {
  it('counts advanced keys and ignores leftover sort params', () => {
    expect(countAdvancedFilters({ vinVerified: 'true', sort: 'price,asc' })).toBe(1);
    expect(countAdvancedFilters({ sort: 'price,desc' })).toBe(0);
  });
});

describe('extras chips', () => {
  const abs = { id: '5', name: 'ABS' };

  it('treats catalog id and name as the same selected extra', () => {
    expect(isExtraSelected(['5'], abs)).toBe(true);
    expect(isExtraSelected(['ABS'], abs)).toBe(true);
    expect(isExtraSelected(['Lyuk'], abs)).toBe(false);
  });

  it('stores the catalog name so search matches listing extras', () => {
    expect(toggleExtraOption(undefined, abs)).toBe('ABS');
    expect(toggleExtraOption('5', abs)).toBe('');
    expect(toggleExtraOption('ABS', abs)).toBe('');
    expect(toggleExtraOption('Lyuk', abs)).toBe('Lyuk,ABS');
  });
});

describe('catalog option hydration', () => {
  it('keeps a URL-selected value in the list before meta loads', () => {
    expect(ensureSelectedOption([], 'Arxa')).toEqual([{ value: 'Arxa', label: 'Arxa' }]);
    expect(ensureSelectedOption([{ value: 'Tam', label: 'Tam' }], 'Arxa')).toEqual([
      { value: 'Arxa', label: 'Arxa' },
      { value: 'Tam', label: 'Tam' },
    ]);
    expect(ensureSelectedOption([{ value: 'Arxa', label: 'Arxa' }], 'Arxa')).toEqual([
      { value: 'Arxa', label: 'Arxa' },
    ]);
  });

  it('keeps a selected color visible when it is missing from catalog', () => {
    expect(colorOptionsWithSelected([], 'Qara')).toEqual([
      { id: '__selected', hex: '#9ca3af', label: 'Qara' },
    ]);
  });

  it('shows extras chips from the URL even without catalog ids', () => {
    expect(extrasOptionsWithSelected([], 'ABS,Lyuk')).toEqual([
      { id: 'ABS', name: 'ABS' },
      { id: 'Lyuk', name: 'Lyuk' },
    ]);
  });
});

describe('normalizeEngineSizeCc', () => {
  it('converts liter-scale values to cc and keeps sm³ as-is', () => {
    expect(normalizeEngineSizeCc('1.6')).toBe('1600');
    expect(normalizeEngineSizeCc('2')).toBe('2000');
    expect(normalizeEngineSizeCc('1500')).toBe('1500');
    expect(normalizeEngineSizeCc('0')).toBe('');
  });

  it('writes cc into search params so the API receives integers', () => {
    expect(buildSearchParams({ engineSizeMin: '1.6', engineSizeMax: '3' }).toString()).toBe(
      'engineSizeMin=1600&engineSizeMax=3000',
    );
    expect(buildSearchParams({ extras: 'ABS,Kondisioner' }).getAll('extras')).toEqual([
      'ABS',
      'Kondisioner',
    ]);
  });
});
