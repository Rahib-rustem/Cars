'use client';

import { useCallback } from 'react';
import type { City } from '@cars/types';
import { useI18n } from '@/shared/contexts/I18nContext';
import { apiClient } from '@/shared/libs/api';

/**
 * The full city list per locale, shared by every picker on the page. The home page mounts
 * several filter fields that each loaded it on their own — /api/cities went out 4× per visit
 * (2026-10-21). One request per locale now; a failed one is dropped so the next call retries.
 */
const fullListByLocale = new Map<string, Promise<City[]>>();

/** Test hook: forget cached lists. */
export function resetCitiesCache(): void {
  fullListByLocale.clear();
}

/** Stable loader for city pickers — backed by GET /api/cities via apiClient. */
export function useLoadCities() {
  const { locale } = useI18n();

  return useCallback(
    async (search: string) => {
      const trimmed = search.trim();
      if (trimmed) {
        const res = await apiClient.get<City[]>('/cities', {
          params: { search: trimmed },
          headers: { 'Accept-Language': locale },
        });
        return res.data;
      }
      let list = fullListByLocale.get(locale);
      if (!list) {
        list = apiClient
          .get<City[]>('/cities', { headers: { 'Accept-Language': locale } })
          .then((res) => res.data);
        fullListByLocale.set(locale, list);
        list.catch(() => fullListByLocale.delete(locale));
      }
      return list;
    },
    [locale],
  );
}
