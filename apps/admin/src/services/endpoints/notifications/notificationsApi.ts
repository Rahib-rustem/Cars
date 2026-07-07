import { baseApi } from '@/services/baseApi';
import type { Notification, Page } from '@cars/types';

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<Page<Notification>, { page?: number; size?: number } | void>({
      query: (params) => ({
        url: '/notifications',
        params: { page: params?.page ?? 0, size: params?.size ?? 20 },
      }),
      providesTags: ['Notifications'],
    }),
    getUnreadNotificationCount: builder.query<number, void>({
      query: () => '/notifications/unread-count',
      transformResponse: (response: { count: number }) => response.count,
      providesTags: ['Notifications'],
    }),
    markNotificationRead: builder.mutation<void, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notifications'],
    }),
    markAllNotificationsRead: builder.mutation<void, void>({
      query: () => ({ url: '/notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notifications'],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useLazyGetNotificationsQuery,
  useGetUnreadNotificationCountQuery,
  useLazyGetUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationsApi;
