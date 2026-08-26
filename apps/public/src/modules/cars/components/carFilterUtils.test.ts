import { describe, expect, it } from 'vitest';
import { resolveFilterHref, catalogQuerySeoPolicy } from './carFilterUtils';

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
