import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LISTING_CARD_GRID_CLASS } from './listingCardGrid';

const dir = dirname(fileURLToPath(import.meta.url));

describe('LISTING_CARD_GRID_CLASS', () => {
  it('uses two columns on mobile, matching /elanlar', () => {
    const tokens = LISTING_CARD_GRID_CLASS.split(/\s+/);
    expect(tokens).toContain('grid-cols-2');
    expect(tokens).toContain('lg:grid-cols-4');
    expect(tokens).not.toContain('sm:grid-cols-2');
  });

  it('is used by catalog listing surfaces so they stay in sync', () => {
    const hub = readFileSync(join(dir, '../views/CatalogHubView.tsx'), 'utf8');
    const listing = readFileSync(join(dir, './CarsListingInfinite.tsx'), 'utf8');
    const similar = readFileSync(join(dir, './SimilarListings.tsx'), 'utf8');
    expect(hub).toContain('LISTING_CARD_GRID_CLASS');
    expect(listing).toContain('LISTING_CARD_GRID_CLASS');
    expect(similar).toContain('LISTING_CARD_GRID_CLASS');
  });
});
