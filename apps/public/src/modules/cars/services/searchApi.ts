import type { SearchSuggestion } from '@cars/types';
import { apiClient } from '@/shared/libs/api';

export const searchApi = {
  suggest(q: string) {
    const params = new URLSearchParams({ q: q.trim() });
    return apiClient.get<SearchSuggestion[]>(`/search/suggest?${params}`);
  },
};
