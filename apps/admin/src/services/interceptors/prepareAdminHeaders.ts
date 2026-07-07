const TOKEN_KEY = 'admin_token';

/** Request-layer auth header for RTK Query */
export function prepareAdminHeaders(headers: Headers): Headers {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return headers;
}

export { TOKEN_KEY };
