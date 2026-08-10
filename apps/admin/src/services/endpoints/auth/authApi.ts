import { baseApi } from '@/services/baseApi';
import type { AdminRegisterRequest, AdminSetupStatus, AuthResponse, LoginRequest } from '@cars/types';

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    ensureCsrf: builder.query<{ token: string }, void>({
      query: () => '/auth/csrf',
    }),
    login: builder.mutation<AuthResponse, LoginRequest>({
      query: (body) => ({
        url: '/auth/login',
        method: 'POST',
        body,
      }),
    }),
    logout: builder.mutation<{ message: string }, void>({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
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
    /** Short-lived, single-use ticket for the WebSocket handshake when it goes to a different
     * origin than the page (see useNotificationWebSocket's buildWsUrl). */
    wsTicket: builder.mutation<{ ticket: string }, void>({
      query: () => ({
        url: '/auth/ws-ticket',
        method: 'POST',
      }),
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
    forgotPassword: builder.mutation<{ message: string; devResetUrl?: string }, { email: string }>({
      query: (body) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body: { ...body, clientApp: 'admin' },
      }),
    }),
    validateResetToken: builder.query<{ valid: boolean; emailHint?: string }, string>({
      query: (token) => ({
        url: '/auth/reset-password/validate',
        params: { token },
      }),
    }),
    resetPassword: builder.mutation<{ message: string }, { token: string; newPassword: string }>({
      query: (body) => ({
        url: '/auth/reset-password',
        method: 'POST',
        body,
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useLogoutMutation,
  useAdminRegisterMutation,
  useGetAdminSetupStatusQuery,
  useLazyGetMeQuery,
  useLazyEnsureCsrfQuery,
  useLazyGetPermissionsQuery,
  useLazyCheckIsAdminQuery,
  useLazyCheckIsSuperAdminQuery,
  useForgotPasswordMutation,
  useLazyValidateResetTokenQuery,
  useResetPasswordMutation,
  useWsTicketMutation,
} = authApi;
