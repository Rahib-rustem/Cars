const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api';

type FetchOptions = {
  /** Next.js fetch revalidation in seconds */
  revalidate?: number;
};

/**
 * Server-only API fetch for SSR / generateMetadata / sitemap.
 * Uses native fetch with ISR caching — never touches browser localStorage.
 */
export async function serverApiGet<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const { revalidate = 3600 } = options;
  const url = `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    next: { revalidate },
  });

  if (!res.ok) {
    throw new Error(`API ${res.status}: ${path}`);
  }

  return res.json() as Promise<T>;
}
