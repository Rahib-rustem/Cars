const CSRF_COOKIE = 'XSRF-TOKEN';
const CSRF_HEADER = 'X-XSRF-TOKEN';

/** @deprecated Legacy localStorage key — cleared on logout/bootstrap. */
export const TOKEN_KEY = 'admin_token';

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

/**
 * The CSRF token the server set as a cookie, to echo in `X-XSRF-TOKEN` on a mutating request.
 *
 * @returns The token, or `null` when no cookie is set yet.
 *
 * @example
 * const csrf = readAdminCsrfToken(); // "3f9c…"
 */
export function readAdminCsrfToken(): string | null {
  return readCookie(CSRF_COOKIE);
}

/** Name of the header the server reads the CSRF token from. */
export const ADMIN_CSRF_HEADER = CSRF_HEADER;

/** Request-layer headers for RTK Query (CSRF when cookie present). */
export function prepareAdminHeaders(headers: Headers): Headers {
  const csrf = readAdminCsrfToken();
  if (csrf) headers.set(CSRF_HEADER, csrf);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return headers;
}
