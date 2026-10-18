import axios, { type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

export interface ApiClientConfig {
  baseURL: string;
  /** @deprecated JWT is HttpOnly cookie; ignored when present. */
  getToken?: () => string | null;
  onUnauthorized?: () => void;
}

declare module 'axios' {
  interface AxiosRequestConfig {
    /**
     * Public, anonymous-by-design calls (e.g. the customs calculator): a 401 is surfaced to the
     * caller as an ordinary error — no silent refresh, and never a redirect to /login.
     */
    skipAuthRedirect?: boolean;
  }
}

const CSRF_COOKIE = 'XSRF-TOKEN';
const CSRF_HEADER = 'X-XSRF-TOKEN';

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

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

function isAuthAttemptUrl(url: string): boolean {
  return /\/auth\/(login|register|otp\/|forgot-password|reset-password|refresh|csrf)/.test(url);
}

/**
 * Factory function — call once per app with the environment-specific base URL.
 * Auth uses HttpOnly ACCESS_TOKEN cookie + CSRF double-submit (XSRF-TOKEN).
 * On 401, silently rotates via POST /auth/refresh once before calling onUnauthorized.
 */
export function createApiClient(config: ApiClientConfig): AxiosInstance {
  const client = axios.create({
    baseURL: config.baseURL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 15_000,
    withCredentials: true,
  });

  let refreshPromise: Promise<boolean> | null = null;

  async function trySilentRefresh(): Promise<boolean> {
    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          await client.get('/auth/csrf');
          await client.post('/auth/refresh');
          return true;
        } catch {
          return false;
        } finally {
          refreshPromise = null;
        }
      })();
    }
    return refreshPromise;
  }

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
    async (error) => {
      const original = error.config as RetryConfig | undefined;
      if (error.response?.status !== 401 || !original || original.skipAuthRedirect) {
        return Promise.reject(error);
      }

      const url = String(original.url ?? '');
      // Credential / OTP / refresh failures — do not redirect or retry-loop.
      if (isAuthAttemptUrl(url) || original._retry) {
        if (!isAuthAttemptUrl(url)) {
          config.onUnauthorized?.();
        }
        return Promise.reject(error);
      }

      const refreshed = await trySilentRefresh();
      if (refreshed) {
        original._retry = true;
        return client.request(original);
      }

      config.onUnauthorized?.();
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
