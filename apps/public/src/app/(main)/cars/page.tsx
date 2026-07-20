import type { Metadata } from 'next';
import { CarsListView } from '@/modules/cars/views/CarsListView';
import { absoluteUrl } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('car.title'),
  description: t('cars.page.desc'),
  alternates: { canonical: absoluteUrl('/cars') },
  robots: { index: true, follow: true },
};
}

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CarsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return <CarsListView searchParams={params} />;
}
