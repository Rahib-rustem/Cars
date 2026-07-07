import { baseApi } from '@/services/baseApi';
import type { AdminStats } from '@cars/types';

export const statisticsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getStats: builder.query<AdminStats, void>({
      query: () => '/admin/stats',
      providesTags: ['Statistics'],
    }),
  }),
});

export const { useGetStatsQuery } = statisticsApi;
