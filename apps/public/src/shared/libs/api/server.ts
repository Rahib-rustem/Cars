const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api';

/** Default short fallback — on-demand revalidateTag/path is the primary freshness mechanism. */
export const DEFAULT_REVALIDATE_SECONDS = 60;

export const CACHE_TAGS = {
  cars: 'cars',
  /** A salon went live/offline, was blocked, deleted or its profile change approved (backend `revalidateDealer`). */
  dealers: 'dealers',
  car: (slug: string) => `car:${slug}`,
  hubMake: (makeSlug: string) => `hub:make:${makeSlug}`,
  hubModel: (makeSlug: string, modelSlug: string) => `hub:model:${makeSlug}/${modelSlug}`,
  hubYear: (makeSlug: string, modelSlug: string, year: string | number) =>
    `hub:year:${makeSlug}/${modelSlug}/${year}`,
  hubCity: (citySlug: string) => `hub:city:${citySlug}`,
  seoSitemap: 'seo:sitemap',
  seoHubs: 'seo:hubs',
} as const;

type FetchOptions = {
  /** Next.js fetch revalidation in seconds (fallback TTL). Default 60. */
  revalidate?: number;
  /** Cache tags for on-demand revalidateTag */
  tags?: string[];
};

/** A non-2xx answer from the API, with its status — so a caller can tell "does not exist" (404)
 * from "the API is failing" (5xx, timeout) instead of treating every failure as missing. */
export class ServerApiError extends Error {
  constructor(public status: number, path: string) {
    super(`API ${status}: ${path}`);
    this.name = 'ServerApiError';
  }
}

/**
 * Server-only API fetch for SSR / generateMetadata / sitemap.
 * Uses native fetch with ISR caching — never touches browser localStorage.
 */
export async function serverApiGet<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const { revalidate = DEFAULT_REVALIDATE_SECONDS, tags } = options;
  const url = `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    next: {
      revalidate,
      ...(tags && tags.length > 0 ? { tags } : {}),
    },
  });

  if (!res.ok) {
    throw new ServerApiError(res.status, path);
  }

  return res.json() as Promise<T>;
}
