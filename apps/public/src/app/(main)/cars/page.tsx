import type { Metadata } from 'next';
import { CarsListView } from '@/modules/cars/views/CarsListView';
import { absoluteUrl } from '@cars/shared/seo';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('car.title'),
  description: t('cars.page.desc'),
  alternates: { canonical: absoluteUrl('/cars') },
  robots: { index: true, follow: true },
};

interface PageProps {
  searchParams: Promise<Record<string, string>>;
}

export default async function CarsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return <CarsListView searchParams={params} />;
}
