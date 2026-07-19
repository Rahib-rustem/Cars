import { apiClient } from '@/shared/libs/api';
import type { Inquiry, Page } from '@cars/types';

export type RichInquiry = Inquiry & { carTitle: string; carSlug: string; carImageUrl?: string | null };

export const inquiriesApi = {
  getBuyerInquiries(params: Record<string, string | number> = {}): Promise<Page<RichInquiry>> {
    return apiClient.get('/buyer/inquiries', { params }).then((r) => r.data);
  },

  getThread(id: number): Promise<RichInquiry> {
    return apiClient.get(`/inquiries/${id}`).then((r) => r.data);
  },

  postMessage(id: number, message: string): Promise<RichInquiry> {
    return apiClient.post(`/inquiries/${id}/messages`, { message }).then((r) => r.data);
  },
};
