import type { Car } from '@cars/types';
import { CACHE_TAGS, ServerApiError, serverApiGet } from '@/shared/libs/api/server';

const isNotFound = (err: unknown) => err instanceof ServerApiError && err.status === 404;

export const carsApi = {
  /**
   * The listing, or null when the API says it does not exist (404). Any other failure (5xx,
   * timeout, network) is thrown: before 2026-11-15 every failure became null, and the detail
   * page now answers null with a real HTTP 404 — an API hiccup must not tell search engines that
   * every listing is gone.
   */
  async getBySlug(slug: string): Promise<Car | null> {
    // Pure id, or leading-id slug (39-mercedes-...), or legacy trailing id
    const leadingId = slug.match(/^(\d+)(?:-|$)/)?.[1];
    const trailingId = !leadingId ? slug.match(/-(\d+)$/)?.[1] : undefined;
    const idHint = leadingId ?? trailingId;
    try {
      if (idHint && /^\d+$/.test(slug)) {
        return await serverApiGet<Car>(`/cars/${slug}`, {
          tags: [CACHE_TAGS.cars, CACHE_TAGS.car(slug)],
        });
      }
      try {
        return await serverApiGet<Car>(`/cars/slug/${encodeURIComponent(slug)}`, {
          tags: [CACHE_TAGS.cars, CACHE_TAGS.car(slug)],
        });
      } catch (err) {
        if (!isNotFound(err) || !idHint) throw err;
        return await serverApiGet<Car>(`/cars/${idHint}`, {
          tags: [CACHE_TAGS.cars, CACHE_TAGS.car(slug), CACHE_TAGS.car(idHint)],
        });
      }
    } catch (err) {
      if (isNotFound(err)) return null;
      throw err;
    }
  },
};
