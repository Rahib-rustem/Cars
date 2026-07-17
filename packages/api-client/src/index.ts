import axios, { type AxiosInstance, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';

export interface ApiClientConfig {
  baseURL: string;
  getToken?: () => string | null;
  onUnauthorized?: () => void;
}

/**
 * Factory function — call once per app with the environment-specific base URL.
 * Each app (public, admin) creates its own instance.
 */
export function createApiClient(config: ApiClientConfig): AxiosInstance {
  const client = axios.create({
    baseURL: config.baseURL,
    headers: { 'Content-Type': 'application/json' },
    timeout: 15_000,
  });

  // ── Request: attach JWT ──
  client.interceptors.request.use((req: InternalAxiosRequestConfig) => {
    const token = config.getToken?.();
    if (token && req.headers) {
      req.headers.Authorization = `Bearer ${token}`;
    }
    return req;
  });

  // ── Response: handle errors globally ──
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

// ─────────────────────────────────────────────
// Typed API helpers
// ─────────────────────────────────────────────

export type { AxiosInstance, AxiosRequestConfig };

/** Extract data from Axios response */
export const unwrap = <T>(promise: Promise<{ data: T }>) => promise.then((r) => r.data);

/** Build query string from an object, omitting undefined/null values */
export function toParams(obj: Record<string, unknown>): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }
  return params;
}
