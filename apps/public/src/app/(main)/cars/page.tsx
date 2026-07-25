import type { Metadata } from 'next';
import { CarsListView } from '@/modules/cars/views/CarsListView';
import { absoluteUrl, defaultOgImage } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';
import {
  catalogQuerySeoPolicy,
  normalizeFilterParams,
} from '@/modules/cars/components/carFilterUtils';

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const t = await getServerT();
  const title = t('car.title');
  const description = t('cars.page.desc');
  const og = defaultOgImage(title);
  const values = normalizeFilterParams(await searchParams);
  const { canonicalPath, index } = catalogQuerySeoPolicy(values, '/cars');
  const canonical = absoluteUrl(canonicalPath);

  return {
    title,
    description,
    alternates: { canonical },
    robots: { index, follow: true },
    openGraph: {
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
