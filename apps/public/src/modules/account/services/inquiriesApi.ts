import { apiClient } from '@/shared/libs/api';
import type { Inquiry, Page } from '@cars/types';

export type RichInquiry = Inquiry & { carTitle: string; carSlug: string; carImageUrl?: string | null };

export const inquiriesApi = {
  getBuyerInquiries(params: Record<string, string | number> = {}): Promise<Page<RichInquiry>> {
    return apiClient.get('/buyer/inquiries', { params }).then((r) => r.data);
  },

  /** Unified inbox — sent (as buyer) and received (on own listings) in one list. */
  getMyInquiries(params: Record<string, string | number> = {}): Promise<Page<RichInquiry>> {
    return apiClient.get('/account/inquiries', { params }).then((r) => r.data);
  },

  getUnreadCount(): Promise<number> {
    return apiClient.get('/account/inquiries/unread-count').then((r) => r.data.count);
  },

  getThread(id: number): Promise<RichInquiry> {
    return apiClient.get(`/inquiries/${id}`).then((r) => r.data);
  },

  postMessage(id: number, message: string): Promise<RichInquiry> {
    return apiClient.post(`/inquiries/${id}/messages`, { message }).then((r) => r.data);
  },

  markRead(id: number): Promise<void> {
    return apiClient.patch(`/inquiries/${id}/read`).then(() => undefined);
  },
};
