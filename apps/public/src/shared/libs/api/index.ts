import { createApiClient, ensureCsrfCookie } from '@cars/api-client';
import { AUTH_USER_KEY } from '@/shared/auth/constants';
import { isSessionGatedPath } from '@/shared/auth/sessionGatedPath';
import { storage } from '@cars/shared';

/**
 * Browser API base — always same-origin `/api` so HttpOnly ACCESS_TOKEN + CSRF cookies
 * bind to the public app host. Dev: Next rewrite → Spring. Prod: reverse proxy.
 */
const API_URL = '/api';

const AUTH_PAGE_PREFIXES = ['/login', '/forgot-password', '/reset-password'];

function isAuthPage(pathname: string): boolean {
  return AUTH_PAGE_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

export const apiClient = createApiClient({
  baseURL: API_URL,
  onUnauthorized: () => {
    if (typeof window === 'undefined') return;
    if (isAuthPage(window.location.pathname)) return;
    // the session is over either way — forget the cached user
    storage.remove(AUTH_USER_KEY);
    // only a page that needs a session sends to /login; on a public page (a listing opened from
    // Google, the catalog) the visitor simply stays as a guest — AUTH-WEB-061
    if (!isSessionGatedPath(window.location.pathname)) return;
    window.location.href = '/login';
  },
});

/** Call before first login / OTP / password-mutating request. */
export async function ensureCsrf(): Promise<void> {
  await ensureCsrfCookie(apiClient);
}

export { ensureCsrfCookie };
