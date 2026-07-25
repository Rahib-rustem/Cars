import { absoluteUrl, getSiteUrl } from '@cars/shared/seo';

/** Google sitemap URL limit per file (leave headroom). */
export const SITEMAP_URL_LIMIT = 40_000;

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function toSitemapDate(value: string | Date | undefined | null): string | undefined {
  if (!value) return undefined;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

/** Absolute image URL for sitemap (rejects empty / data: URLs). */
export function toAbsoluteImageUrl(url: string | null | undefined): string | undefined {
  const raw = url?.trim();
  if (!raw || raw.startsWith('data:')) return undefined;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('//')) return `https:${raw}`;
  if (raw.startsWith('/')) return absoluteUrl(raw);
  return undefined;
}

export interface SitemapUrlEntry {
  loc: string;
  lastModified?: string | Date | null;
  changeFrequency?:
    | 'always'
    | 'hourly'
    | 'daily'
    | 'weekly'
    | 'monthly'
    | 'yearly'
    | 'never';
  priority?: number;
  images?: string[];
}

export function renderUrlSet(entries: SitemapUrlEntry[]): string {
  const body = entries
    .map((entry) => {
      const lastmod = toSitemapDate(entry.lastModified);
      const images = (entry.images ?? [])
        .map(toAbsoluteImageUrl)
        .filter((u): u is string => Boolean(u))
        .slice(0, 10);

      const imageXml = images
        .map(
          (img) =>
            `    <image:image>\n      <image:loc>${escapeXml(img)}</image:loc>\n    </image:image>`,
        )
        .join('\n');

      return [
        '  <url>',
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        lastmod ? `    <lastmod>${lastmod}</lastmod>` : null,
        entry.changeFrequency
          ? `    <changefreq>${entry.changeFrequency}</changefreq>`
          : null,
        entry.priority != null
          ? `    <priority>${entry.priority.toFixed(1)}</priority>`
          : null,
        imageXml || null,
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const hasImages = entries.some((e) => (e.images?.length ?? 0) > 0);
  const imageNs = hasImages
    ? '\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${imageNs}>
${body}
</urlset>
`;
}

export interface SitemapIndexEntry {
  loc: string;
  lastModified?: string | Date | null;
}

export function renderSitemapIndex(entries: SitemapIndexEntry[]): string {
  const body = entries
    .map((entry) => {
      const lastmod = toSitemapDate(entry.lastModified);
      return [
        '  <sitemap>',
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        lastmod ? `    <lastmod>${lastmod}</lastmod>` : null,
        '  </sitemap>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</sitemapindex>
`;
}

export function sitemapResponse(xml: string, revalidateSeconds = 3600): Response {
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': `public, s-maxage=${revalidateSeconds}, stale-while-revalidate=86400`,
    },
  });
}

/** Child sitemap loc. Use `pages` / `hubs` (.xml) or `listings/0` (shard path). */
export function sitemapChildUrl(name: string): string {
  if (name.includes('/')) {
    return `${getSiteUrl()}/sitemaps/${name}`;
  }
  return `${getSiteUrl()}/sitemaps/${name}.xml`;
}
