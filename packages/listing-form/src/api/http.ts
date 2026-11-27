import type { AxiosRequestConfig, AxiosResponse } from 'axios';

/**
 * The HTTP client the listing form talks to the API through — the subset of an axios instance
 * the form uses. Each app passes its own configured instance (base URL, cookies, CSRF header,
 * session refresh), so the form never decides how an app authenticates.
 *
 * @example
 * // apps/public — the site's existing client
 * const http: ListingFormHttp = apiClient;
 *
 * // apps/admin — a client on the same origin rules as the admin panel
 * const http: ListingFormHttp = axios.create({
 *   baseURL: '/api',
 *   withCredentials: true,
 *   xsrfCookieName: 'XSRF-TOKEN',
 *   xsrfHeaderName: 'X-XSRF-TOKEN',
 * });
 */
export interface ListingFormHttp {
  get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<T>>;
  post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<AxiosResponse<T>>;
}
