import type { Locale } from '@cars/shared/i18n';
import { getInfoPageContent } from '@cars/shared/info';
import type { FaqPageContent, InfoPageContent, InfoPageId } from '@cars/shared/info';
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

/** Fill blank CMS FAQ answers from bundled copy (seed drift / incomplete publish). */
function mergeFaqFromFallback(cms: FaqPageContent, fallback: FaqPageContent): FaqPageContent {
  const byKey = new Map<string, string>();
  for (const cat of fallback.categories) {
    for (const item of cat.items) {
      if (item.answer?.trim()) byKey.set(`${cat.id}:${item.id}`, item.answer);
    }
  }
  return {
    ...cms,
    categories: cms.categories.map((cat) => ({
      ...cat,
      items: cat.items.map((item) => {
        if (item.answer?.trim()) return item;
        const answer = byKey.get(`${cat.id}:${item.id}`);
        return answer ? { ...item, answer } : item;
      }),
    })),
  };
}

/** Server-side fetch with ISR cache; falls back to bundled static content. */
export async function fetchInfoPageContent(
  locale: Locale,
  pageId: InfoPageId,
  revalidate = 60,
): Promise<InfoPageContent> {
  const fallback = getInfoPageContent(locale, pageId);
  try {
    const data = await serverApiGet<ContentPageApiResponse>(
      `/content/${pageId}?locale=${locale}`,
      { revalidate },
    );
    if (data.content.type === 'faq' && fallback.type === 'faq') {
      return mergeFaqFromFallback(data.content, fallback);
    }
    return data.content;
  } catch {
    return fallback;
  }
}
