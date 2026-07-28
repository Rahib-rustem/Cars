import type { Car } from '@cars/types';
import { CACHE_TAGS, serverApiGet } from '@/shared/libs/api/server';

export const carsApi = {
  async getBySlug(slug: string): Promise<Car | null> {
    try {
      // Pure id, or turbo-style leading id (39-mercedes-...), or legacy trailing id
      const leadingId = slug.match(/^(\d+)(?:-|$)/)?.[1];
      const trailingId = !leadingId ? slug.match(/-(\d+)$/)?.[1] : undefined;
      const idHint = leadingId ?? trailingId;
      if (idHint && /^\d+$/.test(slug)) {
        return await serverApiGet<Car>(`/cars/${slug}`, {
          tags: [CACHE_TAGS.cars, CACHE_TAGS.car(slug)],
        });
      }
      try {
        return await serverApiGet<Car>(`/cars/slug/${encodeURIComponent(slug)}`, {
          tags: [CACHE_TAGS.cars, CACHE_TAGS.car(slug)],
        });
      } catch {
        if (idHint) {
          return await serverApiGet<Car>(`/cars/${idHint}`, {
            tags: [CACHE_TAGS.cars, CACHE_TAGS.car(slug), CACHE_TAGS.car(idHint)],
          });
        }
        throw new Error('not found');
      }
    } catch {
      return null;
    }
  },
};
