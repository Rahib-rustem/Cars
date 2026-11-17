import type { Metadata } from 'next';
import { absoluteUrl, defaultOgImage, hreflangLanguages, PATH_RESOURCES, withLocale, SITE_NAME } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { ResourcesView } from '@/modules/info/views/ResourcesView';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getServerT(locale);
  const title = t('info.resources.title');
  const description = t('info.resources.intro');
  const canonical = absoluteUrl(withLocale(locale, PATH_RESOURCES));
  const og = defaultOgImage(title);

  return {
    title,
    description,
    alternates: { canonical, languages: hreflangLanguages(PATH_RESOURCES) },
    robots: { index: true, follow: true },
    openGraph: { siteName: SITE_NAME, title, description, url: canonical, images: [og] },
    twitter: { card: 'summary_large_image', title, description, images: [og.url] },
  };
}

export default function Page() {
  return <ResourcesView />;
}
