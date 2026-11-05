import { apiClient } from '@/shared/libs/api';
import type {
  Car, Page, Inquiry, Dealer,
  DealerProfileUpdate, CreateCarRequest,
  DealerVerificationRequest, DealerVerificationStatus,
  DealerSalon, SalonProfileData,
  BusinessApplication,
} from '@cars/types';
import type {
  DealerStats, DealerStatsPeriod, ListingDailyStats,
  ImportPreview, ImportCommitResult, BulkListingRequest, BulkListingResult,
  InquiryDealerStatus, ReplyTemplate,
  DealerTeam, DealerTeamRole, TeamInvitation, MyTeamInvitation,
} from '@cars/types';

let salonRequest: Promise<DealerSalon> | null = null;
/**
 * The navbar (salon name) and the dashboard sidebar both read the salon a moment apart — the
 * in-flight dedupe above missed it, so every dashboard page asked twice (2026-10-23 audit).
 * A just-fetched salon is reused for SALON_FRESH_MS; any salon write clears it.
 */
const SALON_FRESH_MS = 15_000;
let salonCache: { at: number; value: DealerSalon } | null = null;

/** Forget the cached salon (after a salon write, or when the session changes). */
export function invalidateSalonCache(): void {
  salonCache = null;
  salonRequest = null;
}

function salonWrite<T extends DealerSalon>(p: Promise<T>): Promise<T> {
  return p.then((v) => {
    invalidateSalonCache();
    return v;
  });
}

export const dashboardApi = {
  // ── Stats ────────────────────────────────────────────────────
  getStats(period: DealerStatsPeriod = '7d'): Promise<DealerStats> {
    return apiClient.get<DealerStats>('/dashboard/stats', { params: { period } }).then((r) => r.data);
  },

  /** One listing's activity per day for the last `days` (1–90) Baku days, today included. */
  getListingStats(id: number, days = 30): Promise<ListingDailyStats> {
    return apiClient.get<ListingDailyStats>(`/dashboard/listings/${id}/stats`, { params: { days } }).then((r) => r.data);
  },

  // ── My listings ──────────────────────────────────────────────
  getMyListings(params: Record<string, string | number> = {}): Promise<Page<Car>> {
    return apiClient.get<Page<Car>>('/dashboard/listings', { params }).then((r) => r.data);
  },

  // ── Bulk import / bulk actions ───────────────────────────────
  /** The import template as a file (through the client, so an expired session refreshes first). */
  downloadImportTemplate(format: 'xlsx' | 'csv'): Promise<Blob> {
    return apiClient
      .get<Blob>('/dashboard/import/template', { params: { format }, responseType: 'blob' })
      .then((r) => r.data);
  },

  previewImport(file: File): Promise<ImportPreview> {
    const form = new FormData();
    form.append('file', file);
    return apiClient
      .post<ImportPreview>('/dashboard/import/preview', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },

  commitImport(previewToken: string): Promise<ImportCommitResult> {
    return apiClient.post<ImportCommitResult>('/dashboard/import/commit', { previewToken }).then((r) => r.data);
  },

  bulkListings(request: BulkListingRequest): Promise<BulkListingResult> {
    return apiClient.post<BulkListingResult>('/dashboard/listings/bulk', request).then((r) => r.data);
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

  updateInquiry(
    id: number,
    data: { dealerStatus?: InquiryDealerStatus; dealerNote?: string },
  ): Promise<Inquiry & { carTitle: string; carSlug: string }> {
    return apiClient.patch(`/dashboard/inquiries/${id}`, data).then((r) => r.data);
  },

  getInquiryStatusCounts(): Promise<Record<InquiryDealerStatus, number>> {
    return apiClient.get('/dashboard/inquiries/status-counts').then((r) => r.data);
  },

  getReplyTemplates(): Promise<ReplyTemplate[]> {
    return apiClient.get<ReplyTemplate[]>('/dashboard/reply-templates').then((r) => r.data);
  },

  createReplyTemplate(data: { title: string; body: string }): Promise<ReplyTemplate> {
    return apiClient.post<ReplyTemplate>('/dashboard/reply-templates', data).then((r) => r.data);
  },

  updateReplyTemplate(id: number, data: { title: string; body: string }): Promise<ReplyTemplate> {
    return apiClient.put<ReplyTemplate>(`/dashboard/reply-templates/${id}`, data).then((r) => r.data);
  },

  deleteReplyTemplate(id: number): Promise<void> {
    return apiClient.delete(`/dashboard/reply-templates/${id}`).then(() => undefined);
  },

  // ── Team ─────────────────────────────────────────────────────
  getTeam(): Promise<DealerTeam> {
    return apiClient.get<DealerTeam>('/dashboard/team').then((r) => r.data);
  },

  inviteToTeam(data: { phone: string; role: DealerTeamRole }): Promise<TeamInvitation> {
    return apiClient.post<TeamInvitation>('/dashboard/team/invitations', data).then((r) => r.data);
  },

  resendTeamInvitation(id: number): Promise<TeamInvitation> {
    return apiClient.post<TeamInvitation>(`/dashboard/team/invitations/${id}/resend`).then((r) => r.data);
  },

  cancelTeamInvitation(id: number): Promise<void> {
    return apiClient.delete(`/dashboard/team/invitations/${id}`).then(() => undefined);
  },

  changeTeamRole(userId: number, role: DealerTeamRole): Promise<void> {
    return apiClient.patch(`/dashboard/team/members/${userId}`, { role }).then(() => undefined);
  },

  removeTeamMember(userId: number): Promise<void> {
    return apiClient.delete(`/dashboard/team/members/${userId}`).then(() => undefined);
  },

  getMyTeamInvitations(): Promise<MyTeamInvitation[]> {
    return apiClient.get<MyTeamInvitation[]>('/team/invitations').then((r) => r.data);
  },

  acceptTeamInvitation(id: number): Promise<MyTeamInvitation> {
    return apiClient.post<MyTeamInvitation>(`/team/invitations/${id}/accept`).then((r) => r.data);
  },

  declineTeamInvitation(id: number): Promise<void> {
    return apiClient.post(`/team/invitations/${id}/decline`).then(() => undefined);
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

  requestVerification(data: DealerVerificationRequest): Promise<DealerVerificationStatus> {
    return apiClient
      .post<DealerVerificationStatus>('/dealers/me/verify', data)
      .then((r) => {
        invalidateSalonCache(); // the salon carries the verification state
        return r.data;
      });
  },

  getVerificationStatus(): Promise<DealerVerificationStatus | null> {
    return apiClient
      .get<DealerVerificationStatus>('/dealers/me/verify/status', {
        validateStatus: (status) => status === 200 || status === 204,
      })
      .then((r) => (r.status === 204 || !r.data ? null : r.data));
  },

  getSalon(): Promise<DealerSalon> {
    if (salonCache && Date.now() - salonCache.at < SALON_FRESH_MS) {
      return Promise.resolve(salonCache.value);
    }
    if (!salonRequest) {
      const request = apiClient
        .get<DealerSalon>('/dealers/me/salon')
        .then((r) => {
          if (salonRequest === request) salonCache = { at: Date.now(), value: r.data };
          return r.data;
        })
        .finally(() => {
          if (salonRequest === request) salonRequest = null;
        });
      salonRequest = request;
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
    return salonWrite(apiClient.put<DealerSalon>('/dealers/me/salon', data).then((r) => r.data));
  },

  submitSalon(data: SalonProfileData): Promise<DealerSalon> {
    return salonWrite(apiClient.post<DealerSalon>('/dealers/me/salon/submit', data).then((r) => r.data));
  },

  activateSalon(): Promise<DealerSalon> {
    return salonWrite(apiClient.post<DealerSalon>('/dealers/me/salon/activate').then((r) => r.data));
  },

  deactivateSalon(): Promise<DealerSalon> {
    return salonWrite(apiClient.post<DealerSalon>('/dealers/me/salon/deactivate').then((r) => r.data));
  },
};
