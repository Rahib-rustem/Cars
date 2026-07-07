import type { MetadataRoute } from 'next';
import type { SitemapData } from '@cars/types';
import { absoluteUrl, getSiteUrl } from '@cars/shared/seo';
import { serverApiGet } from '@/shared/libs/api/server';

const STATIC_ROUTES: MetadataRoute.Sitemap = [
  { url: getSiteUrl(),           lastModified: new Date(), changeFrequency: 'daily',  priority: 1.0 },
  { url: absoluteUrl('/cars'),    lastModified: new Date(), changeFrequency: 'hourly', priority: 0.9 },
  { url: absoluteUrl('/dealers'), lastModified: new Date(), changeFrequency: 'daily',  priority: 0.8 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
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

  return [...STATIC_ROUTES, ...dynamic];
}
