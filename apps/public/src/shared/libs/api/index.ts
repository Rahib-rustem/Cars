import { createApiClient } from '@cars/api-client';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '@/shared/auth/constants';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api';

const AUTH_PAGE_PREFIXES = ['/login', '/register', '/forgot-password', '/reset-password'];

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

function isAuthPage(pathname: string): boolean {
  return AUTH_PAGE_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

export const apiClient = createApiClient({
  baseURL: API_URL,
  getToken: getAuthToken,
  onUnauthorized: () => {
    if (typeof window === 'undefined') return;
    // Already on an auth screen — let the form show the API error.
    if (isAuthPage(window.location.pathname)) return;
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    window.location.href = '/login';
  },
});
