import { useCallback } from 'react';
import { citiesApi } from '@/services/endpoints/cities/citiesApi';
import { useAppDispatch } from '@/store/hooks';

/** Stable loader for CitySelect — uses admin API client (same proxy/auth as other endpoints). */
export function useLoadCities() {
  const dispatch = useAppDispatch();

  return useCallback(
    async (search: string) => {
      const result = await dispatch(
        citiesApi.endpoints.getCities.initiate(search || undefined, { forceRefetch: true }),
      );
      if (result.error) {
        throw new Error('Failed to load cities');
      }
      return result.data ?? [];
    },
    [dispatch],
  );
}
