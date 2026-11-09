import { describe, expect, it } from 'vitest';
import type { DealerPublic } from '@cars/types';
import { buildDealerMakePageMeta } from './metadata';
import { dealerSchema } from './structured-data';

// Case IDs: docs/flows/dealer-seo/CASES.md (SEO-U-*).
const dealer = {
  id: 4,
  companyName: 'Baku Motors',
  slug: 'baku-motors',
  city: 'Bakı',
  address: 'Nərimanov 1',
  description: 'Rəsmi salon',
  logoUrl: 'https://cdn.example/logo.jpg',
  coverPhotoUrl: 'https://cdn.example/c1.jpg',
  coverPhotoUrls: ['https://cdn.example/c1.jpg', 'https://cdn.example/c2.jpg'],
  website: 'https://bakumotors.az',
  phone: '+994501112233',
  offersFinancing: true,
  offersTradeIn: false,
  offersWarranty: true,
  offersTestDrive: false,
  activeListingCount: 12,
  workingHours: 'B.e.–Cümə 09:00–19:00',
} as unknown as DealerPublic;

describe('buildDealerMakePageMeta', () => {
  it('SEO-U-001 canonical, title and description name the make', () => {
    const meta = buildDealerMakePageMeta(dealer, 'Land Rover', 3);
    expect(meta.pathWithoutLocale).toBe('/avtosalonlar/baku-motors/land-rover');
    expect(meta.canonical).toMatch(/\/avtosalonlar\/baku-motors\/land-rover$/);
    expect(meta.title).toBe('Land Rover — Baku Motors');
    expect(meta.description).toContain('Land Rover');
    expect(meta.description).toContain('3');
    expect(meta.openGraph?.url).toBe(meta.canonical);
  });
});

describe('dealerSchema', () => {
  it('SEO-U-002 carries images, website, services and stocked brands', () => {
    const schema = dealerSchema(dealer, ['Toyota', 'Kia']) as Record<string, unknown>;
    expect(schema['@type']).toBe('AutoDealer');
    expect(schema.image).toEqual([
      'https://cdn.example/logo.jpg',
      'https://cdn.example/c1.jpg',
      'https://cdn.example/c2.jpg',
    ]);
    expect(schema.sameAs).toBe('https://bakumotors.az');
    expect(schema.brand).toEqual([
      { '@type': 'Brand', name: 'Toyota' },
      { '@type': 'Brand', name: 'Kia' },
    ]);
    expect(schema.amenityFeature).toEqual([
      { '@type': 'LocationFeatureSpecification', name: 'Financing', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Warranty', value: true },
    ]);
    // Free-text hours are not schema.org's format — left out rather than emitted invalid.
    expect(schema.openingHours).toBeUndefined();
  });

  it('SEO-U-003 a bare salon gets no empty arrays', () => {
    const bare = { ...dealer, coverPhotoUrl: null, coverPhotoUrls: [], website: null,
      offersFinancing: false, offersWarranty: false } as unknown as DealerPublic;
    const schema = dealerSchema(bare) as Record<string, unknown>;
    expect(schema.image).toBe('https://cdn.example/logo.jpg');
    expect(schema.brand).toBeUndefined();
    expect(schema.amenityFeature).toBeUndefined();
    expect(schema.sameAs).toBeUndefined();
  });
});
