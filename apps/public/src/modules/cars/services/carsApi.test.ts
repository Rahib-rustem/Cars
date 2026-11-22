import { afterEach, describe, expect, it, vi } from 'vitest';
import { carsApi } from './carsApi';

/** The detail page answers `null` with a real HTTP 404 (cars/[slug]/layout.tsx), so only a real
 * "does not exist" may become null — an API failure must not read as a deleted listing. */
const respond = (status: number, body: unknown = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

describe('carsApi.getBySlug', () => {
  it('returns the listing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respond(200, { id: 7, slug: '7-ford-fusion-2012' })));
    await expect(carsApi.getBySlug('7-ford-fusion-2012')).resolves.toMatchObject({ id: 7 });
  });

  it('a deleted listing (404 by slug and by id) is null', async () => {
    const fetch = vi.fn().mockResolvedValue(respond(404));
    vi.stubGlobal('fetch', fetch);
    await expect(carsApi.getBySlug('7-ford-fusion-2012')).resolves.toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2); // slug, then the id fallback
  });

  it('an old slug still finds the listing by its id', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(respond(404))
      .mockResolvedValueOnce(respond(200, { id: 7 })));
    await expect(carsApi.getBySlug('7-old-name')).resolves.toMatchObject({ id: 7 });
  });

  it('an API failure is thrown, not turned into "not found" (2026-11-15)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respond(503)));
    await expect(carsApi.getBySlug('7-ford-fusion-2012')).rejects.toMatchObject({ status: 503 });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    await expect(carsApi.getBySlug('7-ford-fusion-2012')).rejects.toThrow('fetch failed');
  });
});
