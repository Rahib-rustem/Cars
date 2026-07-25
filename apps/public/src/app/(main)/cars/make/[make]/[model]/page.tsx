import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildHubPageMeta, toNextMetadata } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';
import { CatalogHubView } from '@/modules/cars/views/CatalogHubView';
import { seoApi } from '@/modules/cars/services/seoApi';

interface PageProps {
  params: Promise<{ make: string; model: string }>;
  searchParams: Promise<{ page?: string }>;
}

async function loadHub(makeSlug: string, modelSlug: string) {
  try {
    return await seoApi.getModelHub(makeSlug, modelSlug);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { make, model } = await params;
  const sp = await searchParams;
  const hub = await loadHub(make, model);
  if (!hub) return { robots: { index: false, follow: false } };
  const t = await getServerT();
  const title = t('seo.hub.model.title', {
    make: hub.makeName ?? '',
    model: hub.modelName ?? '',
  });
  const description = t('seo.hub.model.desc', {
    make: hub.makeName ?? '',
    model: hub.modelName ?? '',
    count: String(hub.count),
  });
  const page = Math.max(1, Number(sp.page) || 1);
  const path = page > 1 ? `${hub.path}?page=${page}` : hub.path;
  return toNextMetadata(buildHubPageMeta(title, description, path));
}

export default async function ModelHubPage({ params, searchParams }: PageProps) {
  const { make, model } = await params;
  const sp = await searchParams;
  const hub = await loadHub(make, model);
  if (!hub || hub.count < 1) notFound();

  const t = await getServerT();
  const page = Math.max(0, (Number(sp.page) || 1) - 1);
  const carsPage = await seoApi.getCarsPage(
    { make: hub.makeName ?? '', model: hub.modelName ?? '' },
    page,
  );
  const h1 = t('seo.hub.model.title', {
    make: hub.makeName ?? '',
    model: hub.modelName ?? '',
  });
  const makePath = `/cars/make/${hub.makeSlug}`;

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
        { name: hub.makeName ?? '', path: makePath },
        { name: hub.modelName ?? '', path: hub.path },
      ]}
    />
  );
}
