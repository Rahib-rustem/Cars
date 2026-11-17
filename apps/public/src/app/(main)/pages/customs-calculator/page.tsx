import type { Metadata } from 'next';
import {
  absoluteUrl,
  defaultOgImage,
  hreflangLanguages,
  PATH_CUSTOMS_CALCULATOR,
  withLocale,
  SITE_NAME,
  webPageSchema,
} from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { CustomsCalculatorView } from '@/modules/customs/views/CustomsCalculatorView';
import { JsonLd } from '@/shared/components/seo/JsonLd';

/** Served at /sehifeler/gomruk-kalkulyatoru (rewrite in next.config.ts); this folder name is internal. */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getServerT(locale);
  const title = t('customs.page.title');
  const description = t('customs.page.metaDescription');
  const canonical = absoluteUrl(withLocale(locale, PATH_CUSTOMS_CALCULATOR));
  const og = defaultOgImage(title);
  return {
    title,
    description,
    alternates: { canonical, languages: hreflangLanguages(PATH_CUSTOMS_CALCULATOR) },
    robots: { index: true, follow: true },
    openGraph: { siteName: SITE_NAME, title, description, url: canonical, images: [og] },
    twitter: { card: 'summary_large_image', title, description, images: [og.url] },
  };
}

export default async function Page() {
  const locale = await getLocale();
  const t = await getServerT(locale);
  const path = withLocale(locale, PATH_CUSTOMS_CALCULATOR);
  const name = t('customs.page.title');
  return (
    <>
      <JsonLd
        data={webPageSchema({ name, description: t('customs.page.metaDescription'), path, locale })}
      />
      <CustomsCalculatorView />
    </>
  );
}
