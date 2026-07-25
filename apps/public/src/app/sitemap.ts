import type { MetadataRoute } from 'next';
import type { ContentSitemapEntry, SitemapData } from '@cars/types';
import { absoluteUrl, getSiteUrl } from '@cars/shared/seo';
import { INFO_PAGE_PATHS } from '@cars/shared/info';
import { CACHE_TAGS, serverApiGet } from '@/shared/libs/api/server';

async function infoSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const entries = await serverApiGet<ContentSitemapEntry[]>('/content/sitemap', {
      tags: [CACHE_TAGS.seoSitemap],
    });
    const byPath = new Map<string, Date>();
    for (const entry of entries) {
      const existing = byPath.get(entry.path);
      const updated = new Date(entry.updatedAt);
      if (!existing || updated > existing) byPath.set(entry.path, updated);
    }
    return Array.from(byPath.entries()).map(([path, lastModified]) => ({
      url: absoluteUrl(path),
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: path.startsWith('/legal') ? 0.4 : 0.5,
    }));
  } catch {
    return Object.values(INFO_PAGE_PATHS).map((path) => ({
      url: absoluteUrl(path),
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: path.startsWith('/legal') ? 0.4 : 0.5,
    }));
  }
}

const STATIC_ROUTES: MetadataRoute.Sitemap = [
  { url: getSiteUrl(),         lastModified: new Date(), changeFrequency: 'daily',  priority: 1.0 },
  { url: absoluteUrl('/cars'), lastModified: new Date(), changeFrequency: 'hourly', priority: 0.9 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const infoRoutes = await infoSitemapEntries();
  let dynamic: MetadataRoute.Sitemap = [];

  try {
    const data = await serverApiGet<SitemapData>('/seo/sitemap', {
      tags: [CACHE_TAGS.seoSitemap, CACHE_TAGS.cars],
    });

    const carEntries: MetadataRoute.Sitemap = data.cars.map((entry) => ({
      url: absoluteUrl(entry.path),
      lastModified: new Date(entry.lastModified),
      changeFrequency: 'daily',
      priority: 0.8,
    }));

    const landingEntries: MetadataRoute.Sitemap = [
      ...(data.landings?.makes ?? []),
      ...(data.landings?.models ?? []),
      ...(data.landings?.cities ?? []),
    ].map((entry) => ({
      url: absoluteUrl(entry.path),
      lastModified: new Date(entry.lastModified),
      changeFrequency: 'daily' as const,
      priority: 0.75,
    }));

    dynamic = [...carEntries, ...landingEntries];
  } catch {
    // static + info only
  }

  return [...STATIC_ROUTES, ...infoRoutes, ...dynamic];
}
