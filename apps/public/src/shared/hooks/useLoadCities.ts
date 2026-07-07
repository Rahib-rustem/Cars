'use client';

import { useCallback } from 'react';
import { fetchCities } from '@cars/shared/cities';
import { useI18n } from '@/shared/contexts/I18nContext';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api';

/** Stable loader for CitySelect — backed by GET /api/cities */
export function useLoadCities() {
  const { locale } = useI18n();

  return useCallback(
    (search: string) => fetchCities(API_URL, search, { locale }),
    [locale],
  );
}
