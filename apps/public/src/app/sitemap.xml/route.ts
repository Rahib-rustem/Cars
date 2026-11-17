import {
  hubSitemapEntries,
  listingShardCount,
  listingSitemapEntries,
  loadInfoSitemapEntries,
  loadSeoSitemapData,
  newestDate,
  pagesSitemapEntries,
} from '@/shared/libs/seo/loadSitemapData';
import {
  renderSitemapIndex,
  sitemapChildUrl,
  sitemapResponse,
  SITEMAP_URL_LIMIT,
} from '@/shared/libs/seo/sitemapXml';

/** Sitemap index — discovery root for Google / Bing. */
export async function GET() {
  const [info, data] = await Promise.all([loadInfoSitemapEntries(), loadSeoSitemapData()]);
  const listings = listingSitemapEntries(data);
  const hubs = hubSitemapEntries(data);
  const pages = pagesSitemapEntries(info, newestDate(listings), data);
  const shards = listingShardCount(listings.length);

  const index = [
    {
      loc: sitemapChildUrl('pages'),
      lastModified: newestDate(pages),
    },
    {
      loc: sitemapChildUrl('hubs'),
      lastModified: newestDate(hubs) ?? newestDate(pages),
    },
    ...Array.from({ length: shards }, (_, i) => ({
      loc: sitemapChildUrl(`listings/${i}`),
      lastModified:
        newestDate(listings.slice(i * SITEMAP_URL_LIMIT, (i + 1) * SITEMAP_URL_LIMIT)) ??
        newestDate(pages),
    })),
  ];

  return sitemapResponse(renderSitemapIndex(index));
}
