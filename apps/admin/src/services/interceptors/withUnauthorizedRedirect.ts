import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { adminRawBaseQuery } from '@/services/client/adminRawBaseQuery';
import { TOKEN_KEY } from '@/services/interceptors/prepareAdminHeaders';

export const baseQueryWithUnauthorizedRedirect: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await adminRawBaseQuery(args, api, extraOptions);
  if (result.error?.status === 401) {
    const url = typeof args === 'string' ? args : args.url;
    const isAuthAttempt =
      /\/auth\/(login|register|otp\/|forgot-password|reset-password|csrf)/.test(url);
    if (!isAuthAttempt && window.location.pathname !== '/login') {
      try {
        localStorage.removeItem(TOKEN_KEY);
      } catch { /* noop */ }
      window.location.href = '/login';
    }
  }
  return result;
};
