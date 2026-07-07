import { apiClient } from '@/shared/libs/api';
import type { DealerPublic, Page } from '@cars/types';

export const dealersApi = {
  getAll(params: Record<string, string | number> = {}) {
    return apiClient.get<Page<DealerPublic>>('/dealers', { params }).then((r) => r.data);
  },

  getBySlug(slug: string) {
    return apiClient.get<DealerPublic>(`/dealers/slug/${slug}`).then((r) => r.data);
  },

  getById(id: number) {
    return apiClient.get<DealerPublic>(`/dealers/${id}`).then((r) => r.data);
  },
};
