'use client';

import { useCallback } from 'react';
import type { City } from '@cars/types';
import { useI18n } from '@/shared/contexts/I18nContext';
import { apiClient } from '@/shared/libs/api';

/** Stable loader for city pickers — backed by GET /api/cities via apiClient. */
export function useLoadCities() {
  const { locale } = useI18n();

  return useCallback(
    async (search: string) => {
      const trimmed = search.trim();
      const res = await apiClient.get<City[]>('/cities', {
        params: trimmed ? { search: trimmed } : undefined,
        headers: { 'Accept-Language': locale },
      });
      return res.data;
    },
    [locale],
  );
}
