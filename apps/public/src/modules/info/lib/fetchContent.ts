import type { Locale } from '@cars/shared/i18n';
import { getInfoPageContent } from '@cars/shared/info';
import type { InfoPageContent, InfoPageId } from '@cars/shared/info';
import { serverApiGet } from '@/shared/libs/api/server';

interface ContentPageApiResponse {
  id: number;
  pageId: string;
  locale: string;
  status: string;
  content: InfoPageContent;
  updatedAt: string;
  publishedAt: string | null;
}

/** Server-side fetch with ISR cache; falls back to bundled static content. */
export async function fetchInfoPageContent(
  locale: Locale,
  pageId: InfoPageId,
  revalidate = 60,
): Promise<InfoPageContent> {
  try {
    const data = await serverApiGet<ContentPageApiResponse>(
      `/content/${pageId}?locale=${locale}`,
      { revalidate },
    );
    return data.content;
  } catch {
    return getInfoPageContent(locale, pageId);
  }
}
