import { apiClient } from '@/shared/libs/api';
import type { Car, Page } from '@cars/types';

export async function fetchCarsByIds(ids: number[]): Promise<Car[]> {
  if (ids.length === 0) return [];

  const results = await Promise.all(
    ids.map((id) =>
      apiClient
        .get<Car>(`/cars/${id}`)
        .then((r) => r.data)
        .catch(() => null),
    ),
  );

  const byId = new Map(results.filter((car): car is Car => car != null).map((car) => [car.id, car]));
  return ids.map((id) => byId.get(id)).filter((car): car is Car => car != null);
}

export const favoritesApi = {
  getIds(): Promise<number[]> {
    return apiClient.get<number[]>('/account/favorites/ids').then((r) => r.data);
  },

  getList(params: Record<string, string | number> = {}): Promise<Page<Car>> {
    return apiClient.get<Page<Car>>('/account/favorites', { params }).then((r) => r.data);
  },

  add(carId: number): Promise<{ favorited: boolean }> {
    return apiClient.post<{ favorited: boolean }>(`/cars/${carId}/favorites`).then((r) => r.data);
  },

  remove(carId: number): Promise<{ favorited: boolean }> {
    return apiClient.delete<{ favorited: boolean }>(`/cars/${carId}/favorites`).then((r) => r.data);
  },
};
