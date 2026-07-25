import axios, { type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

export interface ApiClientConfig {
  baseURL: string;
  /** @deprecated JWT is HttpOnly cookie; ignored when present. */
  getToken?: () => string | null;
  onUnauthorized?: () => void;
}

const CSRF_COOKIE = 'XSRF-TOKEN';
const CSRF_HEADER = 'X-XSRF-TOKEN';

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const [rawKey, ...rest] = part.trim().split('=');
    if (rawKey === name) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

/**
 * Factory function — call once per app with the environment-specific base URL.
 * Auth uses HttpOnly ACCESS_TOKEN cookie + CSRF double-submit (XSRF-TOKEN).
 */
export function createApiClient(config: ApiClientConfig): AxiosInstance {
  const client = axios.create({
    baseURL: config.baseURL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 15_000,
    withCredentials: true,
  });

  client.interceptors.request.use((req: InternalAxiosRequestConfig) => {
    const method = (req.method ?? 'get').toLowerCase();
    if (method !== 'get' && method !== 'head' && method !== 'options') {
      const csrf = readCookie(CSRF_COOKIE);
      if (csrf && req.headers) {
        req.headers[CSRF_HEADER] = csrf;
      }
    }
    return req;
  });

  client.interceptors.response.use(
    (res) => res,
    (error) => {
      if (error.response?.status === 401) {
        // Credential / OTP failures return 401 — that is not session expiry.
        // Hard-redirecting would reload /login and wipe in-form errors.
        const url = String(error.config?.url ?? '');
        const isAuthAttempt =
          /\/auth\/(login|register|otp\/|forgot-password|reset-password)/.test(url);
        if (!isAuthAttempt) {
          config.onUnauthorized?.();
        }
      }
      return Promise.reject(error);
    }
  );

  return client;
}

/**
 * Ensure a fresh CSRF cookie before mutating auth calls.
 * Always hits /auth/csrf so a stale/mismatched cookie cannot block login.
 */
export async function ensureCsrfCookie(client: AxiosInstance): Promise<void> {
  await client.get('/auth/csrf');
}

export type { AxiosInstance, AxiosRequestConfig };

/** Extract data from Axios response */
export const unwrap = <T>(promise: Promise<{ data: T }>) => promise.then((r) => r.data);

/** Build query string from an object, omitting undefined/null values */
export function toParams(obj: Record<string, unknown>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(String(key), String(value));
    }
  }
  return params;
}
