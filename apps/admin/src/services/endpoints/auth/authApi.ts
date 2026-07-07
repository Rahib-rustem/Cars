import { baseApi } from '@/services/baseApi';
import type { AdminRegisterRequest, AdminSetupStatus, AuthResponse, LoginRequest } from '@cars/types';

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (body) => ({
        url: '/auth/login',
        method: 'POST',
        body,
      }),
    }),
    adminRegister: builder.mutation<AuthResponse, AdminRegisterRequest>({
      query: (body) => ({
        url: '/auth/admin/register',
        method: 'POST',
        body,
      }),
    }),
    getAdminSetupStatus: builder.query<AdminSetupStatus, void>({
      query: () => '/auth/admin/setup-status',
    }),
    getMe: builder.query<AuthResponse, void>({
      query: () => '/auth/me',
      providesTags: ['Auth'],
    }),
    checkIsAdmin: builder.query<{ isAdmin: boolean }, void>({
      query: () => '/admin/me/is-admin',
    }),
    checkIsSuperAdmin: builder.query<{ isSuperAdmin: boolean }, void>({
      query: () => '/admin/me/is-super-admin',
    }),
    getPermissions: builder.query<{ permissions: string[] }, void>({
      query: () => '/admin/me/permissions',
      providesTags: ['Auth'],
    }),
  }),
});

export const {
  useLoginMutation,
  useAdminRegisterMutation,
  useGetAdminSetupStatusQuery,
  useLazyGetMeQuery,
  useLazyGetPermissionsQuery,
  useLazyCheckIsAdminQuery,
  useLazyCheckIsSuperAdminQuery,
} = authApi;
