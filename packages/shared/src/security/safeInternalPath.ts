/**
 * Safe same-origin path for post-login redirects and notification links.
 * Rejects protocol-relative URLs, backslash tricks, and external schemes.
 */
export function safeInternalPath(raw: string | null | undefined, fallback = '/'): string {
  if (!raw) return fallback;
  let path = raw.trim();
  if (!path) return fallback;

  try {
    path = decodeURIComponent(path);
  } catch {
    return fallback;
  }

  path = path.replace(/\\/g, '/');

  if (!path.startsWith('/')) return fallback;
  if (path.startsWith('//')) return fallback;
  if (path.includes('://')) return fallback;
  if (/^[a-z][a-z0-9+.-]*:/i.test(path)) return fallback;
  if (path.includes('\0')) return fallback;

  return path;
}
