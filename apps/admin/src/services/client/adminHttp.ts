import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { API_URL } from '@/services/client/adminRawBaseQuery';
import { ADMIN_CSRF_HEADER, readAdminCsrfToken } from '@/services/interceptors/prepareAdminHeaders';
import { redirectToLogin, trySilentRefresh } from '@/services/interceptors/withUnauthorizedRedirect';

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const MUTATING = new Set(['post', 'put', 'patch', 'delete']);

/**
 * The admin panel's axios client for the shared listing form (`@cars/listing-form`, which talks
 * axios). Same rules as the panel's RTK client: same base URL and cookies, CSRF header on writes,
 * and a 401 renews the session through the panel's single `trySilentRefresh` — never a second
 * refresher, which the server would treat as refresh-token reuse and end the session.
 *
 * @example
 * <ListingFormEnvProvider env={{ http: adminHttp, … }}>…</ListingFormEnvProvider>
 */
export const adminHttp = axios.create({ baseURL: API_URL, withCredentials: true });

adminHttp.interceptors.request.use((req) => {
  if (MUTATING.has((req.method ?? 'get').toLowerCase())) {
    const csrf = readAdminCsrfToken();
    if (csrf) req.headers.set(ADMIN_CSRF_HEADER, csrf);
  }
  return req;
});

adminHttp.interceptors.response.use(undefined, async (error: AxiosError) => {
  const original = error.config as RetryConfig | undefined;
  if (error.response?.status !== 401 || !original || original._retry) throw error;
  original._retry = true;
  if (await trySilentRefresh()) return adminHttp.request(original);
  redirectToLogin();
  throw error;
});
