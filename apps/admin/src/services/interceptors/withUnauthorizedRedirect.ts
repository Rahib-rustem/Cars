import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { adminRawBaseQuery } from '@/services/client/adminRawBaseQuery';
import { TOKEN_KEY } from '@/services/interceptors/prepareAdminHeaders';

const API_URL = import.meta.env.DEV
  ? '/api'
  : (import.meta.env.VITE_API_URL ?? '/api');

let refreshPromise: Promise<boolean> | null = null;

function readCookie(name: string): string | null {
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === name) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

function isAuthAttemptUrl(url: string): boolean {
  return /\/auth\/(login|register|otp\/|forgot-password|reset-password|refresh|csrf)/.test(url);
}

/**
 * Rotates the session once (POST /auth/refresh). Concurrent callers share one request: the server
 * treats a second use of the same refresh token as theft and ends the session, so every admin
 * client — RTK here, the listing form's axios client (`adminHttp`) — must refresh through this.
 *
 * @returns Whether the session was renewed.
 *
 * @example
 * if (await trySilentRefresh()) return retry();
 */
export async function trySilentRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        await fetch(`${API_URL}/auth/csrf`, { credentials: 'include' });
        const csrf = readCookie('XSRF-TOKEN');
        const res = await fetch(`${API_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(csrf ? { 'X-XSRF-TOKEN': csrf } : {}),
          },
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

const PUBLIC_ONLY_PATHS = ['/login', '/register', '/forgot-password', '/reset-password'];

/** Ends the admin session on this tab and goes to /login (unless already on a public auth page). */
export function redirectToLogin() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch { /* noop */ }
  // Already on a public-only auth page (e.g. reset-password with a token in the URL) —
  // don't hard-navigate away. Let that page's own unauthenticated-state UI render instead
  // of discarding query params like ?token=... on the way to /login.
  if (!PUBLIC_ONLY_PATHS.includes(window.location.pathname)) {
    window.location.href = '/login';
  }
}

export const baseQueryWithUnauthorizedRedirect: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const result = await adminRawBaseQuery(args, api, extraOptions);
  if (result.error?.status !== 401) {
    return result;
  }

  const url = typeof args === 'string' ? args : args.url;
  if (isAuthAttemptUrl(url)) {
    return result;
  }

  const refreshed = await trySilentRefresh();
  if (refreshed) {
    return adminRawBaseQuery(args, api, extraOptions);
  }

  redirectToLogin();
  return result;
};
