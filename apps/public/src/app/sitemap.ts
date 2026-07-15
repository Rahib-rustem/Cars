import type { MetadataRoute } from 'next';
import type { ContentSitemapEntry, SitemapData } from '@cars/types';
import { absoluteUrl, getSiteUrl } from '@cars/shared/seo';
import { INFO_PAGE_PATHS } from '@cars/shared/info';
import { serverApiGet } from '@/shared/libs/api/server';

async function infoSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const entries = await serverApiGet<ContentSitemapEntry[]>('/content/sitemap', { revalidate: 3600 });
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
  { url: getSiteUrl(),           lastModified: new Date(), changeFrequency: 'daily',  priority: 1.0 },
  { url: absoluteUrl('/cars'),    lastModified: new Date(), changeFrequency: 'hourly', priority: 0.9 },
  { url: absoluteUrl('/dealers'), lastModified: new Date(), changeFrequency: 'daily',  priority: 0.8 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const infoRoutes = await infoSitemapEntries();
  let dynamic: MetadataRoute.Sitemap = [];

  try {
    const data = await serverApiGet<SitemapData>('/seo/sitemap', { revalidate: 3600 });

    const carEntries: MetadataRoute.Sitemap = data.cars.map((entry) => ({
      url: absoluteUrl(entry.path),
      lastModified: new Date(entry.lastModified),
      changeFrequency: 'daily',
      priority: 0.8,
    }));

    const dealerEntries: MetadataRoute.Sitemap = data.dealers.map((entry) => ({
      url: absoluteUrl(entry.path),
      lastModified: new Date(entry.lastModified),
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

    dynamic = [...carEntries, ...dealerEntries];
  } catch {
    // Sitemap still serves static routes if API is unavailable
  }

  return [...STATIC_ROUTES, ...infoRoutes, ...dynamic];
}
