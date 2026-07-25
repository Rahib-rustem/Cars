import type { Metadata } from 'next';
import type { CarStatus } from '@cars/types';
import { CarDetailView, getCar } from '@/modules/cars/views/CarDetailView';
import { buildCarPageMeta, toNextMetadata } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';

interface PageProps {
  params: Promise<{ slug: string }>;
}

const INDEXABLE_STATUSES: CarStatus[] = ['ACTIVE'];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const car = await getCar(slug);
  if (!car) {
    const t = await getServerT(locale);
    return { title: t('common.noResults'), robots: { index: false, follow: false } };
  }

  const meta = toNextMetadata(buildCarPageMeta(car, locale));
  if (!INDEXABLE_STATUSES.includes(car.status)) {
    return { ...meta, robots: { index: false, follow: true } };
  }
  return meta;
}

export default async function CarDetailPage({ params }: PageProps) {
  const { slug } = await params;
  return <CarDetailView slug={slug} />;
}
