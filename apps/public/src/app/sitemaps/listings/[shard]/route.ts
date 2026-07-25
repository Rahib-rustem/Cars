import { notFound } from 'next/navigation';
import {
  listingShardCount,
  listingSitemapEntries,
  loadSeoSitemapData,
} from '@/shared/libs/seo/loadSitemapData';
import {
  renderUrlSet,
  sitemapResponse,
  SITEMAP_URL_LIMIT,
} from '@/shared/libs/seo/sitemapXml';

interface RouteContext {
  params: Promise<{ shard: string }>;
}

/** ACTIVE listing URLs + primary image (Google image sitemap). */
export async function GET(_request: Request, context: RouteContext) {
  const { shard: shardParam } = await context.params;
  const shard = Number(shardParam);
  if (!Number.isInteger(shard) || shard < 0) notFound();

  const data = await loadSeoSitemapData();
  const listings = listingSitemapEntries(data);
  const shards = listingShardCount(listings.length);
  if (shard >= shards) notFound();

  const slice = listings.slice(shard * SITEMAP_URL_LIMIT, (shard + 1) * SITEMAP_URL_LIMIT);
  return sitemapResponse(renderUrlSet(slice));
}
