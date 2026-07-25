import { hubSitemapEntries, loadSeoSitemapData } from '@/shared/libs/seo/loadSitemapData';
import { renderUrlSet, sitemapResponse } from '@/shared/libs/seo/sitemapXml';

/** Path hubs: make, make+model, and city collection pages. */
export async function GET() {
  const data = await loadSeoSitemapData();
  return sitemapResponse(renderUrlSet(hubSitemapEntries(data)));
}
