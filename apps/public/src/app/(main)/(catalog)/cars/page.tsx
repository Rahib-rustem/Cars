import type { Metadata } from 'next';
import { CarsListView } from '@/modules/cars/views/CarsListView';
import {
  absoluteUrl,
  defaultOgImage,
  hreflangLanguages,
  withLocale,
  SITE_NAME,
} from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import {
  catalogQuerySeoPolicy,
  normalizeFilterParams,
} from '@/modules/cars/components/carFilterUtils';

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getServerT(locale);
  const title = t('car.title');
  const description = t('cars.page.desc');
  const og = defaultOgImage(title);
  const values = normalizeFilterParams(await searchParams);
  const { canonicalPath, index } = catalogQuerySeoPolicy(values, '/elanlar');
  const canonical = absoluteUrl(withLocale(locale, canonicalPath));

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: hreflangLanguages(canonicalPath),
    },
    robots: { index, follow: true },
    openGraph: {
      siteName: SITE_NAME,
      title,
      description,
      url: canonical,
      images: [og],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [og.url],
    },
  };
}

export default async function CarsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return <CarsListView searchParams={params} />;
}
