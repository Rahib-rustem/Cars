import { beforeEach, describe, expect, it, vi } from 'vitest';

const serverApiGet = vi.fn();
vi.mock('@/shared/libs/api/server', () => ({
  CACHE_TAGS: { cars: 'cars', dealers: 'dealers' },
  serverApiGet: (...args: unknown[]) => serverApiGet(...args),
}));
vi.mock('@/shared/i18n/getServerT', () => ({ getServerT: async () => (key: string) => key }));

import { DealerListingGrid } from './components/DealerListingGrid';
import { getDealer, getDealerMakes } from './views/DealerDetailView';

const emptyPage = { content: [], totalElements: 0, totalPages: 0, number: 0, size: 12, first: true, last: true, empty: true };

// The backend revalidates the `cars` tag whenever a listing is approved, edited or removed. Before
// 2026-11-15 the salon page's fetches carried no tag, so it kept serving the old cards (e2e B2 saw a
// previous run's BMW on the salon page). Case: docs/flows/dealer-onboarding/CASES.md DO-072.
describe('the salon page refreshes with its listings', () => {
  beforeEach(() => serverApiGet.mockReset());

  it('DO-072 the listing grid is tagged `cars`', async () => {
    serverApiGet.mockResolvedValue(emptyPage);
    await DealerListingGrid({ dealerId: 7 });
    expect(serverApiGet).toHaveBeenCalledWith(expect.stringMatching(/^\/cars\/dealer\/7\?/), { tags: ['cars'] });
  });

  it('DO-072/DO-073 the make chips are tagged `cars`; the salon itself `dealers` + `cars`', async () => {
    serverApiGet.mockResolvedValue([]);
    await getDealerMakes(7);
    expect(serverApiGet).toHaveBeenCalledWith('/cars/dealer/7/makes', { tags: ['cars'] });

    serverApiGet.mockResolvedValue({ id: 7 });
    await getDealer('baku-motors');
    expect(serverApiGet).toHaveBeenCalledWith('/dealers/slug/baku-motors', { tags: ['dealers', 'cars'] });
  });
});
