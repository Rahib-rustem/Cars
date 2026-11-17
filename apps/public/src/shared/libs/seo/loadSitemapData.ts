import type { ContentSitemapEntry, SitemapData } from '@cars/types';
import { SUPPORTED_LOCALES } from '@cars/shared/i18n/runtime';
import {
  absoluteUrl,
  blogPostPath,
  PATH_BLOG,
  PATH_CUSTOMS_CALCULATOR,
  PATH_SHOWROOMS,
  withLocale,
} from '@cars/shared/seo';
import { SITEMAP_INFO_ROUTES } from '@cars/shared/info';
import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '@cars/shared/product';
import { CACHE_TAGS, serverApiGet } from '@/shared/libs/api/server';
import { getAllBlogPosts } from '@/modules/blog/data/posts';
import type { SitemapUrlEntry } from './sitemapXml';
import { SITEMAP_URL_LIMIT } from './sitemapXml';

/** Bump when the calculator page's content meaningfully changes. */
const CUSTOMS_CALCULATOR_LAST_MODIFIED = new Date('2026-10-17T00:00:00Z');

/** Last time the home/catalog pages themselves changed — used only while there is no listing
 * and no info page date to go by. */
const STATIC_PAGES_LAST_MODIFIED = new Date('2026-11-17T00:00:00Z');

const HIDDEN_INFO_PATHS = new Set(
  PUBLIC_SHOWROOM_PROGRAM_ENABLED
    ? []
    : ['/komek/avtosalonlar', '/avtosalonlar', '/dealers'],
);

/** Emit locale URLs (AZ/home unprefixed; en|ru prefixed on concrete paths). Dedupe identical locs. */
function expandLocales(
  pathWithoutLocale: string,
  base: Omit<SitemapUrlEntry, 'loc'>,
): SitemapUrlEntry[] {
  const seen = new Set<string>();
  const out: SitemapUrlEntry[] = [];
  for (const locale of SUPPORTED_LOCALES) {
    const loc = absoluteUrl(withLocale(locale, pathWithoutLocale));
    if (seen.has(loc)) continue;
    seen.add(loc);
    out.push({ ...base, loc });
  }
  return out;
}

export async function loadInfoSitemapEntries(): Promise<SitemapUrlEntry[]> {
  try {
    const entries = await serverApiGet<ContentSitemapEntry[]>('/content/sitemap', {
      tags: [CACHE_TAGS.seoSitemap],
    });
    const byPath = new Map<string, Date>();
    for (const entry of entries) {
      if (HIDDEN_INFO_PATHS.has(entry.path)) continue;
      const existing = byPath.get(entry.path);
      const updated = new Date(entry.updatedAt);
      if (!existing || updated > existing) byPath.set(entry.path, updated);
    }
    return Array.from(byPath.entries()).flatMap(([path, lastModified]) =>
      expandLocales(path, {
        lastModified,
        changeFrequency: 'monthly',
        priority: path.startsWith('/huquqi') || path.startsWith('/sehifeler') ? 0.4 : 0.5,
      }),
    );
  } catch {
    return SITEMAP_INFO_ROUTES.filter((path) => !HIDDEN_INFO_PATHS.has(path)).flatMap((path) =>
      expandLocales(path, {
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: path.startsWith('/huquqi') || path.startsWith('/sehifeler') ? 0.4 : 0.5,
      }),
    );
  }
}

export async function loadSeoSitemapData(): Promise<SitemapData | null> {
  try {
    return await serverApiGet<SitemapData>('/seo/sitemap', {
      tags: [CACHE_TAGS.seoSitemap, CACHE_TAGS.cars],
    });
  } catch (err) {
    // Without this the listings + hubs sitemaps silently went empty for months (a backend 500
    // from 2026-07-25 to 2026-10-19). Keep serving the static pages, but say why loudly.
    console.error('[sitemap] /seo/sitemap failed — listing and hub URLs are missing from the sitemap', err);
    return null;
  }
}

export function pagesSitemapEntries(
  info: SitemapUrlEntry[],
  newestListing?: Date | null,
  data?: SitemapData | null,
): SitemapUrlEntry[] {
  // Never «now»: with no listings (prod 2026-11-17) home and /elanlar got the request time, so
  // every fetch said they had just changed — a lastmod Google learns to ignore.
  const homeLastMod = newestListing ?? newestDate(info) ?? STATIC_PAGES_LAST_MODIFIED;
  return [
    ...expandLocales('/', {
      lastModified: homeLastMod,
      changeFrequency: 'daily',
      priority: 1.0,
    }),
    ...expandLocales('/elanlar', {
      lastModified: homeLastMod,
      changeFrequency: 'hourly',
      priority: 0.9,
    }),
    // Fixed date: the page itself only changes on deploy; a per-request lastmod tells
    // crawlers it changed every visit and gets ignored.
    ...expandLocales(PATH_CUSTOMS_CALCULATOR, {
      lastModified: CUSTOMS_CALCULATOR_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.6,
    }),
    ...info,
    ...blogSitemapEntries(),
    ...showroomIndexEntry(data),
  ];
}

/** /bloq in az/en/ru (its own copy is translated) and every post at its AZ URL only — the posts
 * are written in Azerbaijani, their en/ru URLs canonicalise to it. Missing from every sitemap
 * before 2026-11-17. */
export function blogSitemapEntries(): SitemapUrlEntry[] {
  const posts = getAllBlogPosts();
  if (posts.length === 0) return [];
  return [
    ...expandLocales(PATH_BLOG, {
      lastModified: new Date(posts[0].publishedAt),
      changeFrequency: 'weekly',
      priority: 0.5,
    }),
    ...posts.map((post) => ({
      loc: absoluteUrl(blogPostPath(post.slug)),
      lastModified: new Date(post.publishedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
  ];
}

/**
 * /avtosalonlar — AZ-only canonical, like the salon pages. Listed only while at least one salon is
 * live: an empty directory is a thin page. Missing from every sitemap before 2026-11-17.
 */
export function showroomIndexEntry(data: SitemapData | null | undefined): SitemapUrlEntry[] {
  const salons = dealerSitemapEntries(data ?? null);
  if (salons.length === 0) return [];
  return [{
    loc: absoluteUrl(PATH_SHOWROOMS),
    lastModified: newestDate(salons) ?? undefined,
    changeFrequency: 'daily',
    priority: 0.7,
  }];
}

export function hubSitemapEntries(data: SitemapData | null): SitemapUrlEntry[] {
  if (!data?.landings) return [];
  const topLevel = [
    ...(data.landings.makes ?? []),
    ...(data.landings.models ?? []),
    ...(data.landings.cities ?? []),
  ].flatMap((entry) =>
    expandLocales(entry.path, {
      lastModified: entry.lastModified,
      changeFrequency: 'daily',
      priority: 0.75,
    }),
  );
  // One tier deeper than make/model/city hubs — same crawlable mesh, lower priority signal.
  const years = (data.landings.years ?? []).flatMap((entry) =>
    expandLocales(entry.path, {
      lastModified: entry.lastModified,
      changeFrequency: 'daily',
      priority: 0.6,
    }),
  );
  // City × make × model combos — AZ-only (the page is statically generated for the default
  // locale only, see the route's own comment), so no expandLocales here: an en/ru-prefixed
  // URL would just serve the same AZ-rendered content, which is worse than not listing it.
  const cityModels = (data.landings.cityModels ?? []).map((entry) => ({
    loc: absoluteUrl(entry.path),
    lastModified: entry.lastModified,
    changeFrequency: 'daily' as const,
    priority: 0.7,
  }));
  return [...topLevel, ...years, ...cityModels, ...dealerSitemapEntries(data)];
}

/**
 * Live salons and their salon×make pages (backend lists only salons with ≥1 live listing).
 * AZ-only like cityModels: both pages canonicalise to the AZ URL.
 */
export function dealerSitemapEntries(data: SitemapData | null): SitemapUrlEntry[] {
  if (!PUBLIC_SHOWROOM_PROGRAM_ENABLED || !data?.dealers?.length) return [];
  return data.dealers.map((entry) => {
    const isMakePage = entry.path.split('/').filter(Boolean).length > 2;
    return {
      loc: absoluteUrl(entry.path),
      lastModified: entry.lastModified,
      changeFrequency: 'daily' as const,
      priority: isMakePage ? 0.55 : 0.65,
    };
  });
}

export function listingSitemapEntries(data: SitemapData | null): SitemapUrlEntry[] {
  if (!data?.cars?.length) return [];
  return data.cars.flatMap((entry) =>
    expandLocales(entry.path, {
      lastModified: entry.lastModified,
      changeFrequency: 'daily',
      priority: 0.8,
      images: entry.imageUrl ? [entry.imageUrl] : undefined,
    }),
  );
}

export function newestDate(entries: SitemapUrlEntry[]): Date | null {
  let max: number | null = null;
  for (const e of entries) {
    if (!e.lastModified) continue;
    const t = new Date(e.lastModified).getTime();
    if (Number.isNaN(t)) continue;
    if (max == null || t > max) max = t;
  }
  return max == null ? null : new Date(max);
}

export function listingShardCount(listingCount: number): number {
  return Math.max(1, Math.ceil(listingCount / SITEMAP_URL_LIMIT));
}
