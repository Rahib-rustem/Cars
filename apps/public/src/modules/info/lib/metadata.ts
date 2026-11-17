import type { Metadata } from 'next';
import type { Locale } from '@cars/shared/i18n';
import { INFO_PAGE_PATHS } from '@cars/shared/info';
import type { InfoPageId } from '@cars/shared/info';
import {
  absoluteUrl,
  defaultOgImage,
  hreflangLanguages,
  withLocale,
  SITE_NAME,
} from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { fetchInfoPageContent } from './fetchContent';

export async function infoPageMetadata(pageId: InfoPageId, locale?: Locale): Promise<Metadata> {
  const resolved = locale ?? (await getLocale());
  const content = await fetchInfoPageContent(resolved, pageId);
  const path = INFO_PAGE_PATHS[pageId];
  const canonical = absoluteUrl(withLocale(resolved, path));
  const og = defaultOgImage(content.meta.title);
  return {
    // Seeded titles already end in the brand («Haqqımızda — Avtoline»); through the layout's
    // «%s | Avtoline» template they read «… — Avtoline | Avtoline» (seen on prod 2026-11-17).
    title: content.meta.title.includes(SITE_NAME) ? { absolute: content.meta.title } : content.meta.title,
    description: content.meta.description,
    alternates: {
      canonical,
      languages: hreflangLanguages(path),
    },
    robots: { index: true, follow: true },
    openGraph: {
      siteName: SITE_NAME,
      title: content.meta.title,
      description: content.meta.description,
      url: canonical,
      images: [og],
    },
    twitter: {
      card: 'summary_large_image',
      title: content.meta.title,
      description: content.meta.description,
      images: [og.url],
    },
  };
}
