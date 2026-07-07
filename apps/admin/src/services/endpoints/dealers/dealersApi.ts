import { baseApi } from '@/services/baseApi';
import type { AdminDealer, DealerVerificationRequestDto, Page, DealerTier } from '@cars/types';

export interface DealersQueryParams {
  verified?: boolean;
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
      invalidatesTags: ['VerificationRequests'],
    }),
  }),
});

export const {
  useGetDealersQuery,
  useVerifyDealerMutation,
  useDisableDealerMutation,
  useGetVerificationRequestsQuery,
  useApproveVerificationRequestMutation,
  useRejectVerificationRequestMutation,
} = dealersApi;
