import { baseApi } from '@/services/baseApi';
import type { ListingReport, Page } from '@cars/types';

export interface ListingReportsQueryParams {
  page?: number;
  size?: number;
}

export const reportsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getListingReports: builder.query<Page<ListingReport>, ListingReportsQueryParams | void>({
      query: (params) => ({ url: '/admin/listing-reports', params: params ?? {} }),
      providesTags: ['ListingReports'],
    }),
    getListingReportsCount: builder.query<{ count: number }, void>({
      query: () => '/admin/listing-reports/count',
      providesTags: ['ListingReports'],
    }),
    dismissListingReport: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/listing-reports/${id}`, method: 'DELETE' }),
      invalidatesTags: ['ListingReports'],
    }),
  }),
});

export const {
  useGetListingReportsQuery,
  useGetListingReportsCountQuery,
  useDismissListingReportMutation,
} = reportsApi;
