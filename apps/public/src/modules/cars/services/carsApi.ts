import type { Car } from '@cars/types';
import { serverApiGet } from '@/shared/libs/api/server';

export const carsApi = {
  async getBySlug(slug: string): Promise<Car | null> {
    try {
      const isId = /^\d+$/.test(slug);
      const path = isId ? `/cars/${slug}` : `/cars/slug/${encodeURIComponent(slug)}`;
      return await serverApiGet<Car>(path, { revalidate: 300 });
    } catch {
      return null;
    }
  },
};
