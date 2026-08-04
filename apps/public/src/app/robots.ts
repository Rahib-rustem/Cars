import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@cars/shared/seo';

// AI-model TRAINING crawlers only — they harvest the whole catalog to build a base model and
// send us nothing back (no referral traffic). Blocked entirely, unlike the search/citation bots
// below (OAI-SearchBot, PerplexityBot, Claude-SearchBot, etc.), which stay allowed under the
// default `*` rule since they fetch live content to answer a real user's query and can send
// that user to us — the same value a Google Search listing has. This is a courtesy signal, not
// enforcement: a scraper ignoring robots.txt entirely isn't stopped by this (see docs/SEO.md).
const AI_TRAINING_CRAWLERS = ['GPTBot', 'CCBot', 'Google-Extended'];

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
          '/avtosalonlar',
          '/dealers',
          '/komek/avtosalonlar',
          '/elanlar/yarat',
          '/en/elanlar/yarat',
          '/ru/elanlar/yarat',
        ],
      },
      ...AI_TRAINING_CRAWLERS.map((userAgent) => ({ userAgent, disallow: '/' })),
    ],
    // Index → /sitemaps/pages.xml, hubs.xml, listings/{n}
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl.replace(/^https?:\/\//, ''),
  };
}
