import { describe, expect, it, vi } from 'vitest';
import type { SitemapData } from '@cars/types';

vi.mock('@/shared/libs/api/server', () => ({ CACHE_TAGS: {}, serverApiGet: vi.fn() }));

import robots from '@/app/robots';
import { dealerSitemapEntries, hubSitemapEntries } from './loadSitemapData';

// Case IDs: docs/flows/dealer-seo/CASES.md (SEO-U-004/005).
const data = {
  cars: [],
  landings: { makes: [], models: [], cities: [], years: [], cityModels: [] },
  dealers: [
    { path: '/avtosalonlar/baku-motors', lastModified: '2026-11-04T10:00:00' },
    { path: '/avtosalonlar/baku-motors/toyota', lastModified: '2026-11-03T10:00:00' },
  ],
} as unknown as SitemapData;

describe('salon sitemap entries', () => {
  it('SEO-U-004 salon and salon×make URLs, AZ-only, salon above make page', () => {
    const entries = dealerSitemapEntries(data);
    expect(entries.map((e) => new URL(e.loc).pathname)).toEqual([
      '/avtosalonlar/baku-motors',
      '/avtosalonlar/baku-motors/toyota',
    ]);
    expect(entries[0].priority).toBeGreaterThan(entries[1].priority ?? 0);
    expect(hubSitemapEntries(data).map((e) => e.loc)).toEqual(entries.map((e) => e.loc));
    expect(dealerSitemapEntries(null)).toEqual([]);
  });
});

describe('robots', () => {
  it('SEO-U-005 salon pages are crawlable while the showroom program is on', () => {
    const rules = robots().rules;
    const all = (Array.isArray(rules) ? rules : [rules]).find((r) => r.userAgent === '*');
    const disallow = ([] as string[]).concat(all?.disallow ?? []);
    expect(disallow).not.toContain('/avtosalonlar');
    expect(disallow).not.toContain('/dealers');
    expect(disallow).toContain('/dashboard/');
  });
});
