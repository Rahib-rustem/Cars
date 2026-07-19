import type { Metadata } from 'next';
import { CarDetailView, getCar } from '@/modules/cars/views/CarDetailView';
import { buildCarPageMeta, toNextMetadata } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';


interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const car = await getCar(slug);
  if (!car) {
    const t = await getServerT();
    return { title: t('common.noResults'), robots: { index: false, follow: false } };
  }
  return toNextMetadata(buildCarPageMeta(car));
}

export default async function CarDetailPage({ params }: PageProps) {
  const { slug } = await params;
  return <CarDetailView slug={slug} />;
}
