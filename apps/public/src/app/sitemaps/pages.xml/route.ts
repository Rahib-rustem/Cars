import {
  listingSitemapEntries,
  loadInfoSitemapEntries,
  loadSeoSitemapData,
  newestDate,
  pagesSitemapEntries,
} from '@/shared/libs/seo/loadSitemapData';
import { renderUrlSet, sitemapResponse } from '@/shared/libs/seo/sitemapXml';

/** Core pages: home, catalog, help/legal info, blog, salon directory. */
export async function GET() {
  const [info, data] = await Promise.all([loadInfoSitemapEntries(), loadSeoSitemapData()]);
  const listings = listingSitemapEntries(data);
  const entries = pagesSitemapEntries(info, newestDate(listings), data);
  return sitemapResponse(renderUrlSet(entries));
}
