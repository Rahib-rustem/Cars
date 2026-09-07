import { apiClient } from '@/shared/libs/api';
import type {
  Car, Page, Inquiry, Dealer,
  DealerProfileUpdate, CreateCarRequest,
  DealerVerificationRequest, DealerVerificationStatus,
  DealerSalon, SalonProfileData,
  BusinessApplication,
} from '@cars/types';
import type { DealerStats } from '@cars/types';

let salonRequest: Promise<DealerSalon> | null = null;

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

  getInquiryThread(id: number): Promise<Inquiry & { carTitle: string; carSlug: string }> {
    return apiClient.get(`/inquiries/${id}`).then((r) => r.data);
  },

  postInquiryMessage(
    id: number,
    message: string,
  ): Promise<Inquiry & { carTitle: string; carSlug: string }> {
    return apiClient.post(`/inquiries/${id}/messages`, { message }).then((r) => r.data);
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

  requestVerification(data: DealerVerificationRequest): Promise<DealerVerificationStatus> {
    return apiClient
      .post<DealerVerificationStatus>('/dealers/me/verify', data)
      .then((r) => r.data);
  },

  getVerificationStatus(): Promise<DealerVerificationStatus | null> {
    return apiClient
      .get<DealerVerificationStatus>('/dealers/me/verify/status', {
        validateStatus: (status) => status === 200 || status === 204,
      })
      .then((r) => (r.status === 204 || !r.data ? null : r.data));
  },

  getSalon(): Promise<DealerSalon> {
    if (!salonRequest) {
      salonRequest = apiClient
        .get<DealerSalon>('/dealers/me/salon')
        .then((r) => r.data)
        .finally(() => {
          salonRequest = null;
        });
    }
    return salonRequest;
  },

  getOrderEligibleMakes(): Promise<string[]> {
    return apiClient.get<string[]>('/dealers/me/order-eligible-makes').then((r) => r.data);
  },

  getBusinessApplication(): Promise<BusinessApplication | null> {
    return apiClient
      .get<BusinessApplication>('/dealers/me/business-application', {
        validateStatus: (status) => status === 200 || status === 204,
      })
      .then((response) => (response.status === 204 ? null : response.data));
  },

  submitBusinessApplication(data: {
    /** Single "Ad Soyad" field — written to the account on submit. */
    applicantName: string;
    companyName: string;
    /** One-line activity subtitle. */
    tagline?: string;
    taxId?: string;
    /** Public salon contact number — buyer-facing, not the applicant's account phone. */
    phone?: string;
    addresses?: string[];
    city?: string;
    website?: string;
    contactEmail?: string;
    /** About the salon — free text, seeds the initial dealer description. */
    notes?: string;
    workingHours?: string;
    logoUrl?: string;
    coverPhotoUrls?: string[];
    offersFinancing?: boolean;
    offersTradeIn?: boolean;
    offersWarranty?: boolean;
    offersTestDrive?: boolean;
    officialRequested?: boolean;
    /** Full brand list when officialRequested (Distributor); otherwise empty. */
    makes: string[];
    whatsapp?: string;
  }): Promise<BusinessApplication> {
    return apiClient.post<BusinessApplication>('/dealers/me/business-application', data).then((r) => r.data);
  },

  saveSalonDraft(data: SalonProfileData): Promise<DealerSalon> {
    return apiClient.put<DealerSalon>('/dealers/me/salon', data).then((r) => r.data);
  },

  submitSalon(data: SalonProfileData): Promise<DealerSalon> {
    return apiClient.post<DealerSalon>('/dealers/me/salon/submit', data).then((r) => r.data);
  },

  activateSalon(): Promise<DealerSalon> {
    return apiClient.post<DealerSalon>('/dealers/me/salon/activate').then((r) => r.data);
  },

  deactivateSalon(): Promise<DealerSalon> {
    return apiClient.post<DealerSalon>('/dealers/me/salon/deactivate').then((r) => r.data);
  },
};
