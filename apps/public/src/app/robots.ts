import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@cars/shared/seo';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/dashboard/',
          '/account/',
          '/login',
          '/forgot-password',
          '/reset-password',
          '/api/',
          // Showroom program paused — keep out of crawl queues
          '/dealers',
          '/avtosalonlar',
          '/help/dealers',
        ],
      },
    ],
    // Index → /sitemaps/pages.xml, hubs.xml, listings/{n}
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl.replace(/^https?:\/\//, ''),
  };
}
