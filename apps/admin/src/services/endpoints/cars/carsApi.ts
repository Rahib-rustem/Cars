import { baseApi } from '@/services/baseApi';
import {
  decrementPendingModeration,
  incrementPendingModeration,
} from '@/store/slices/sidebarSlice';
import type { AdminCar, AdminCreateCarRequest, BulkActionResult, CreateCarRequest, Page, CarStatus } from '@cars/types';

export interface CarsQueryParams {
  status?: CarStatus;
  page?: number;
  size?: number;
  search?: string;
  sort?: string;
}

export interface ModerationQueryParams {
  status?: CarStatus;
  page?: number;
  size?: number;
  search?: string;
  sort?: string;
}

export const carsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCars: builder.query<Page<AdminCar>, CarsQueryParams | void>({
      query: (params) => ({
        url: '/admin/cars',
        params: params ?? {},
      }),
      providesTags: ['Cars'],
    }),
    getModerationQueue: builder.query<Page<AdminCar>, ModerationQueryParams | void>({
      query: (params) => ({
        url: '/admin/moderation/queue',
        params: params ?? { size: 20 },
      }),
      providesTags: ['ModerationQueue'],
    }),
    getModerationCount: builder.query<number, void>({
      query: () => '/admin/moderation/count',
      transformResponse: (response: { count: number }) => response.count,
      providesTags: ['ModerationQueue'],
    }),
    approveCar: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/cars/${id}/approve`, method: 'PATCH' }),
      invalidatesTags: ['Cars', 'ModerationQueue', 'Statistics', 'Notifications'],
      async onQueryStarted(_id, { dispatch, queryFulfilled }) {
        dispatch(decrementPendingModeration());
        try {
          await queryFulfilled;
        } catch {
          dispatch(incrementPendingModeration());
        }
      },
    }),
    rejectCar: builder.mutation<void, { id: number; reason: string }>({
      query: ({ id, reason }) => ({
        url: `/admin/cars/${id}/reject`,
        method: 'PATCH',
        body: { reason },
      }),
      invalidatesTags: ['Cars', 'ModerationQueue', 'Statistics', 'Notifications'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        dispatch(decrementPendingModeration());
        try {
          await queryFulfilled;
        } catch {
          dispatch(incrementPendingModeration());
        }
      },
    }),
    archiveCar: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/cars/${id}/archive`, method: 'PATCH' }),
      invalidatesTags: ['Cars', 'Statistics'],
    }),
    deleteCar: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/cars/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Cars', 'Statistics'],
    }),
    bulkArchiveCars: builder.mutation<BulkActionResult, number[]>({
      query: (ids) => ({
        url: '/admin/cars/bulk/archive',
        method: 'POST',
        body: { ids },
      }),
      invalidatesTags: ['Cars', 'Statistics'],
    }),
    bulkDeleteCars: builder.mutation<BulkActionResult, number[]>({
      query: (ids) => ({
        url: '/admin/cars/bulk/delete',
        method: 'POST',
        body: { ids },
      }),
      invalidatesTags: ['Cars', 'Statistics'],
    }),
    getCar: builder.query<AdminCar, number>({
      query: (id) => `/admin/cars/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Cars', id }],
    }),
    createCar: builder.mutation<AdminCar, AdminCreateCarRequest>({
      query: (body) => ({ url: '/admin/cars', method: 'POST', body }),
      invalidatesTags: ['Cars', 'Statistics', 'ModerationQueue'],
    }),
    updateCar: builder.mutation<AdminCar, { id: number; body: CreateCarRequest }>({
      query: ({ id, body }) => ({ url: `/admin/cars/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Cars', 'Statistics', 'ModerationQueue'],
    }),
  }),
});

export const {
  useGetCarsQuery,
  useGetCarQuery,
  useGetModerationQueueQuery,
  useGetModerationCountQuery,
  useLazyGetModerationQueueQuery,
  useApproveCarMutation,
  useRejectCarMutation,
  useArchiveCarMutation,
  useDeleteCarMutation,
  useCreateCarMutation,
  useUpdateCarMutation,
  useBulkArchiveCarsMutation,
  useBulkDeleteCarsMutation,
} = carsApi;
