import type { Metadata } from 'next';
import type { Locale } from '@cars/shared/i18n';
import { INFO_PAGE_PATHS } from '@cars/shared/info';
import type { InfoPageId } from '@cars/shared/info';
import { absoluteUrl } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { fetchInfoPageContent } from './fetchContent';

export async function infoPageMetadata(pageId: InfoPageId, locale?: Locale): Promise<Metadata> {
  const resolved = locale ?? (await getLocale());
  const content = await fetchInfoPageContent(resolved, pageId);
  return {
    title: content.meta.title,
    description: content.meta.description,
    alternates: { canonical: absoluteUrl(INFO_PAGE_PATHS[pageId]) },
    robots: { index: true, follow: true },
  };
}
