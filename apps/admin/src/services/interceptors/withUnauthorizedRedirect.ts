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
    if (window.location.pathname !== '/login') {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = '/login';
    }
  }
  return result;
};
