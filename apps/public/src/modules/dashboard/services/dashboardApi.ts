import { apiClient } from '@/shared/libs/api';
import type {
  Car, Page, Inquiry, Dealer,
  DealerProfileUpdate, CreateCarRequest,
} from '@cars/types';
import type { DealerStats } from '@cars/types';

export const dashboardApi = {
  // ── Stats ────────────────────────────────────────────────────
  getStats(): Promise<DealerStats> {
    return apiClient.get<DealerStats>('/dashboard/stats').then((r) => r.data);
  },

  // ── My listings ──────────────────────────────────────────────
  getMyListings(params: Record<string, string | number> = {}): Promise<Page<Car>> {
    return apiClient.get<Page<Car>>('/dashboard/listings', { params }).then((r) => r.data);
  },

  createListing(data: CreateCarRequest): Promise<Car> {
    return apiClient.post<Car>('/cars', data).then((r) => r.data);
  },

  updateListing(id: number, data: Partial<CreateCarRequest>): Promise<Car> {
    return apiClient.put<Car>(`/cars/${id}`, data).then((r) => r.data);
  },

  markSold(id: number): Promise<void> {
    return apiClient.patch(`/cars/${id}/sold`).then(() => undefined);
  },

  deleteListing(id: number): Promise<void> {
    return apiClient.delete(`/cars/${id}`).then(() => undefined);
  },

  // ── Inquiries ────────────────────────────────────────────────
  getMyInquiries(params: Record<string, string | number> = {}): Promise<Page<Inquiry & { carTitle: string; carSlug: string }>> {
    return apiClient.get('/dashboard/inquiries', { params }).then((r) => r.data);
  },

  markInquiryRead(id: number): Promise<void> {
    return apiClient.patch(`/inquiries/${id}/read`).then(() => undefined);
  },

  // ── Dealer profile ───────────────────────────────────────────
  getMyProfile(): Promise<Dealer> {
    return apiClient.get<Dealer>('/dashboard/profile').then((r) => r.data);
  },

  updateProfile(data: DealerProfileUpdate): Promise<Dealer> {
    return apiClient.put<Dealer>('/dashboard/profile', data).then((r) => r.data);
  },

  changePassword(data: { currentPassword: string; newPassword: string }): Promise<void> {
    return apiClient.post('/dashboard/change-password', data).then(() => undefined);
  },

  requestVerification(data: { showroomAddress: string; businessRegNo?: string }): Promise<void> {
    return apiClient.post('/dashboard/verification-request', data).then(() => undefined);
  },
};
