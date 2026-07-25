import type { ContentSitemapEntry, SitemapData } from '@cars/types';
import { absoluteUrl, getSiteUrl } from '@cars/shared/seo';
import { SITEMAP_INFO_ROUTES } from '@cars/shared/info';
import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '@cars/shared/product';
import { CACHE_TAGS, serverApiGet } from '@/shared/libs/api/server';
import type { SitemapUrlEntry } from './sitemapXml';
import { SITEMAP_URL_LIMIT } from './sitemapXml';

const HIDDEN_INFO_PATHS = new Set(
  PUBLIC_SHOWROOM_PROGRAM_ENABLED ? [] : ['/help/dealers', '/dealers', '/avtosalonlar'],
);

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
    return Array.from(byPath.entries()).map(([path, lastModified]) => ({
      loc: absoluteUrl(path),
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: path.startsWith('/legal') ? 0.4 : 0.5,
    }));
  } catch {
    return SITEMAP_INFO_ROUTES.filter((path) => !HIDDEN_INFO_PATHS.has(path)).map((path) => ({
      loc: absoluteUrl(path),
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: path.startsWith('/legal') ? 0.4 : 0.5,
    }));
  }
}

export async function loadSeoSitemapData(): Promise<SitemapData | null> {
  try {
    return await serverApiGet<SitemapData>('/seo/sitemap', {
      tags: [CACHE_TAGS.seoSitemap, CACHE_TAGS.cars],
    });
  } catch {
    return null;
  }
}

export function pagesSitemapEntries(info: SitemapUrlEntry[], newestListing?: Date | null): SitemapUrlEntry[] {
  const homeLastMod = newestListing ?? new Date();
  return [
    {
      loc: getSiteUrl(),
      lastModified: homeLastMod,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      loc: absoluteUrl('/cars'),
      lastModified: homeLastMod,
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    ...info,
  ];
}

export function hubSitemapEntries(data: SitemapData | null): SitemapUrlEntry[] {
  if (!data?.landings) return [];
  return [
    ...(data.landings.makes ?? []),
    ...(data.landings.models ?? []),
    ...(data.landings.cities ?? []),
  ].map((entry) => ({
    loc: absoluteUrl(entry.path),
    lastModified: entry.lastModified,
    changeFrequency: 'daily' as const,
    priority: 0.75,
  }));
}

export function listingSitemapEntries(data: SitemapData | null): SitemapUrlEntry[] {
  if (!data?.cars?.length) return [];
  return data.cars.map((entry) => ({
    loc: absoluteUrl(entry.path),
    lastModified: entry.lastModified,
    changeFrequency: 'daily' as const,
    priority: 0.8,
    images: entry.imageUrl ? [entry.imageUrl] : undefined,
  }));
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
