import { baseApi } from '@/services/baseApi';
import type { AdminUser, Page } from '@cars/types';

export interface UsersQueryParams {
  page?: number;
  size?: number;
  search?: string;
  sort?: string;
}

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<Page<AdminUser>, UsersQueryParams | void>({
      query: (params) => ({
        url: '/admin/users',
        params: params ?? { size: 20 },
      }),
      providesTags: ['Users'],
    }),
    enableUser: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/users/${id}/enable`, method: 'PATCH' }),
      invalidatesTags: ['Users'],
    }),
    disableUser: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/users/${id}/disable`, method: 'PATCH' }),
      invalidatesTags: ['Users'],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useEnableUserMutation,
  useDisableUserMutation,
} = usersApi;
