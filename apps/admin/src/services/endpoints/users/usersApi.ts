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
    getUser: builder.query<AdminUser, number>({
      query: (id) => `/admin/users/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Users', id }],
    }),
    createUser: builder.mutation<AdminUser, AdminCreateUserPayload>({
      query: (body) => ({ url: '/admin/users', method: 'POST', body }),
      invalidatesTags: ['Users', 'Statistics'],
    }),
    updateUser: builder.mutation<AdminUser, { id: number; body: AdminUpdateUserPayload }>({
      query: ({ id, body }) => ({ url: `/admin/users/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Users'],
    }),
    deleteUser: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/users/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Users', 'Statistics'],
    }),
  }),
});

export interface AdminCreateUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  role: 'BUYER' | 'DEALER';
  companyName?: string;
}

export interface AdminUpdateUserPayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
  enabled?: boolean;
  role?: 'BUYER' | 'DEALER';
}

export const {
  useGetUsersQuery,
  useGetUserQuery,
  useEnableUserMutation,
  useDisableUserMutation,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} = usersApi;
