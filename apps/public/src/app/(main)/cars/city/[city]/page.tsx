import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildHubPageMeta, toNextMetadata } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';
import { CatalogHubView } from '@/modules/cars/views/CatalogHubView';
import { seoApi } from '@/modules/cars/services/seoApi';

interface PageProps {
  params: Promise<{ city: string }>;
  searchParams: Promise<{ page?: string }>;
}

async function loadHub(citySlug: string) {
  try {
    return await seoApi.getCityHub(citySlug);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { city } = await params;
  const sp = await searchParams;
  const hub = await loadHub(city);
  if (!hub) return { robots: { index: false, follow: false } };
  const t = await getServerT();
  const title = t('seo.hub.city.title', { city: hub.name });
  const description = t('seo.hub.city.desc', {
    city: hub.name,
    count: String(hub.count),
  });
  const page = Math.max(1, Number(sp.page) || 1);
  const path = page > 1 ? `${hub.path}?page=${page}` : hub.path;
  return toNextMetadata(buildHubPageMeta(title, description, path));
}

export default async function CityHubPage({ params, searchParams }: PageProps) {
  const { city } = await params;
  const sp = await searchParams;
  const hub = await loadHub(city);
  if (!hub || hub.count < 1) notFound();

  const t = await getServerT();
  const page = Math.max(0, (Number(sp.page) || 1) - 1);
  const carsPage = await seoApi.getCarsPage({ location: hub.name }, page);
  const h1 = t('seo.hub.city.title', { city: hub.name });

  return (
    <CatalogHubView
      hub={hub}
      carsPage={carsPage}
      page={page}
      basePath={hub.path}
      h1={h1}
      breadcrumbs={[
        { name: t('nav.home'), path: '/' },
        { name: t('nav.cars'), path: '/cars' },
        { name: hub.name, path: hub.path },
      ]}
    />
  );
}
