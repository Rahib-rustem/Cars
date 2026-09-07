import { baseApi } from '@/services/baseApi';
import type {
  AdminDealer,
  AdminSalonReview,
  DealerSalon,
  DealerVerificationRequestDto,
  DealerBrandAuthorization,
  Page,
  DealerTier,
  DealerBusinessType,
  DealerBrandAuthorizationType,
  BusinessApplication,
} from '@cars/types';

export interface DealersQueryParams {
  verified?: boolean;
  businessType?: DealerBusinessType;
  page?: number;
  size?: number;
  search?: string;
  sort?: string;
}

export interface VerificationQueryParams {
  status?: string;
  page?: number;
  size?: number;
}

export const dealersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getDealers: builder.query<Page<AdminDealer>, DealersQueryParams | void>({
      query: (params) => ({
        url: '/admin/dealers',
        params: params ?? {},
      }),
      providesTags: ['Dealers'],
    }),
    verifyDealer: builder.mutation<void, { id: number; tier: DealerTier }>({
      query: ({ id, tier }) => ({
        url: `/admin/dealers/${id}/verify`,
        method: 'PATCH',
        body: { tier },
      }),
      invalidatesTags: ['Dealers', 'Statistics', 'VerificationRequests'],
    }),
    disableDealer: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/dealers/${id}/disable`, method: 'PATCH' }),
      invalidatesTags: ['Dealers'],
    }),
    getDealerBrandAuthorizations: builder.query<DealerBrandAuthorization[], number>({
      query: (id) => `/admin/dealers/${id}/brand-authorizations`,
      providesTags: (_r, _e, id) => [{ type: 'Dealers', id }],
    }),
    createDealerBrandAuthorization: builder.mutation<
      DealerBrandAuthorization,
      {
        dealerId: number;
        make: string;
        authorizationType: DealerBrandAuthorizationType;
        documents?: string;
        notes?: string;
      }
    >({
      query: ({ dealerId, ...body }) => ({
        url: `/admin/dealers/${dealerId}/brand-authorizations`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_r, _e, { dealerId }) => [{ type: 'Dealers', id: dealerId }],
    }),
    approveDealerBrandAuthorization: builder.mutation<DealerBrandAuthorization, number>({
      query: (id) => ({ url: `/admin/dealer-brand-authorizations/${id}/approve`, method: 'PATCH' }),
      invalidatesTags: ['Dealers'],
    }),
    revokeDealerBrandAuthorization: builder.mutation<DealerBrandAuthorization, number>({
      query: (id) => ({ url: `/admin/dealer-brand-authorizations/${id}/revoke`, method: 'PATCH' }),
      invalidatesTags: ['Dealers', 'Cars'],
    }),
    getBusinessApplications: builder.query<
      Page<BusinessApplication>,
      { page?: number; size?: number; search?: string; sort?: string; status?: string } | void
    >({
      query: (params) => ({ url: '/admin/business-applications', params: params ?? {} }),
      providesTags: ['BusinessApplications'],
    }),
    getBusinessApplicationsCount: builder.query<{ count: number; ids: number[] }, void>({
      query: () => '/admin/business-applications/count',
      providesTags: ['BusinessApplications'],
    }),
    updateBusinessApplication: builder.mutation<
      BusinessApplication,
      { id: number; companyName: string; taxId: string; website?: string; notes: string }
    >({
      query: ({ id, ...body }) => ({ url: `/admin/business-applications/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['BusinessApplications'],
    }),
    approveBusinessApplication: builder.mutation<BusinessApplication, number | { id: number; publish?: boolean }>({
      query: (arg) => {
        const { id, publish } = typeof arg === 'number' ? { id: arg, publish: undefined } : arg;
        return {
          url: `/admin/business-applications/${id}/approve`,
          method: 'PATCH',
          body: publish ? { publish } : undefined,
        };
      },
      invalidatesTags: ['Dealers', 'BusinessApplications'],
    }),
    rejectBusinessApplication: builder.mutation<BusinessApplication, { id: number; reason: string }>({
      query: ({ id, reason }) => ({ url: `/admin/business-applications/${id}/reject`, method: 'PATCH', body: { reason } }),
      invalidatesTags: ['BusinessApplications'],
    }),
    getVerificationRequests: builder.query<Page<DealerVerificationRequestDto>, VerificationQueryParams | void>({
      query: (params) => ({
        url: '/admin/verification-requests',
        params: params ?? { status: 'PENDING' },
      }),
      providesTags: ['VerificationRequests'],
    }),
    approveVerificationRequest: builder.mutation<DealerVerificationRequestDto, number>({
      query: (id) => ({
        url: `/admin/verification-requests/${id}/approve`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Dealers', 'VerificationRequests', 'Statistics'],
    }),
    rejectVerificationRequest: builder.mutation<DealerVerificationRequestDto, { id: number; reason: string }>({
      query: ({ id, reason }) => ({
        url: `/admin/verification-requests/${id}/reject`,
        method: 'PATCH',
        body: { reason },
      }),
      invalidatesTags: ['VerificationRequests', 'SalonReviews'],
    }),
    getSalonReviews: builder.query<Page<AdminSalonReview>, { page?: number; size?: number } | void>({
      query: (params) => ({
        url: '/admin/salon-reviews',
        params: params ?? {},
      }),
      providesTags: ['SalonReviews'],
    }),
    getSalonReviewsCount: builder.query<{ count: number; ids: number[] }, void>({
      query: () => '/admin/salon-reviews/count',
      providesTags: ['SalonReviews'],
    }),
    approveSalonReview: builder.mutation<DealerSalon, number>({
      query: (dealerId) => ({
        url: `/admin/salon-reviews/${dealerId}/approve`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Dealers', 'SalonReviews', 'VerificationRequests', 'Statistics'],
    }),
    rejectSalonReview: builder.mutation<DealerSalon, { dealerId: number; reason: string }>({
      query: ({ dealerId, reason }) => ({
        url: `/admin/salon-reviews/${dealerId}/reject`,
        method: 'PATCH',
        body: { reason },
      }),
      invalidatesTags: ['SalonReviews', 'VerificationRequests'],
    }),
    getDealer: builder.query<AdminDealer, number>({
      query: (id) => `/admin/dealers/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Dealers', id }],
    }),
    /** Dealers have no salon profile — this is the business application they were approved from. 204 (no application on file) resolves to null. */
    getDealerApplication: builder.query<BusinessApplication | null, number>({
      query: (id) => `/admin/dealers/${id}/application`,
      transformResponse: (response: BusinessApplication | undefined | '') => response || null,
      providesTags: (_r, _e, id) => [{ type: 'Dealers', id }],
    }),
    createDealer: builder.mutation<AdminDealer, AdminCreateDealerPayload>({
      query: (body) => ({ url: '/admin/dealers', method: 'POST', body }),
      invalidatesTags: ['Dealers', 'Statistics'],
    }),
    updateDealer: builder.mutation<AdminDealer, { id: number; body: AdminUpdateDealerPayload }>({
      query: ({ id, body }) => ({ url: `/admin/dealers/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Dealers', 'Statistics'],
    }),
    deleteDealer: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/dealers/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Dealers', 'Statistics', 'Cars'],
    }),
  }),
});

export interface AdminCreateDealerPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  companyName: string;
  city?: string;
  website?: string;
  address?: string;
}

export interface AdminUpdateDealerPayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
  enabled?: boolean;
  companyName?: string;
  city?: string;
  website?: string;
  address?: string;
  addresses?: string[];
  description?: string;
  logoUrl?: string;
  coverPhotoUrl?: string;
  coverPhotoUrls?: string[];
  salonPhone?: string;
  salonEmail?: string;
  whatsapp?: string;
  workingHours?: string;
  offersFinancing?: boolean;
  offersTradeIn?: boolean;
  offersWarranty?: boolean;
  offersTestDrive?: boolean;
  taxId?: string;
  businessRegNo?: string;
  businessType?: DealerBusinessType;
  officialRepresentative?: boolean;
}

export const {
  useGetDealersQuery,
  useGetDealerQuery,
  useLazyGetDealerQuery,
  useGetDealerApplicationQuery,
  useVerifyDealerMutation,
  useDisableDealerMutation,
  useGetDealerBrandAuthorizationsQuery,
  useCreateDealerBrandAuthorizationMutation,
  useApproveDealerBrandAuthorizationMutation,
  useRevokeDealerBrandAuthorizationMutation,
  useGetBusinessApplicationsQuery,
  useGetBusinessApplicationsCountQuery,
  useUpdateBusinessApplicationMutation,
  useApproveBusinessApplicationMutation,
  useRejectBusinessApplicationMutation,
  useCreateDealerMutation,
  useUpdateDealerMutation,
  useDeleteDealerMutation,
  useGetVerificationRequestsQuery,
  useApproveVerificationRequestMutation,
  useRejectVerificationRequestMutation,
  useGetSalonReviewsQuery,
  useGetSalonReviewsCountQuery,
  useApproveSalonReviewMutation,
  useRejectSalonReviewMutation,
} = dealersApi;
