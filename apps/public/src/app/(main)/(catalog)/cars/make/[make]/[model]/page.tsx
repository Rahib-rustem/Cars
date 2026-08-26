import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildHubPageMeta, toNextMetadata } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { CatalogHubView } from '@/modules/cars/views/CatalogHubView';
import { HubModelLinks } from '@/modules/cars/components/HubModelLinks';
import { HubYearLinks } from '@/modules/cars/components/HubYearLinks';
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
  const locale = await getLocale();
  const t = await getServerT(locale);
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
  return toNextMetadata(buildHubPageMeta(title, description, hub.path, locale), {
    index: page <= 1,
    follow: true,
  });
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
  const makePath = `/elanlar/marka/${hub.makeSlug}`;

  return (
    <CatalogHubView
      hub={hub}
      carsPage={carsPage}
      basePath={hub.path}
      h1={h1}
      breadcrumbs={[
        { name: t('nav.cars'), path: '/elanlar' },
        { name: hub.makeName ?? '', path: makePath },
        { name: hub.modelName ?? '', path: hub.path },
      ]}
      relatedLinks={
        <>
          <HubYearLinks
            makeSlug={hub.makeSlug ?? make}
            modelSlug={hub.modelSlug ?? model}
            modelName={hub.modelName ?? ''}
          />
          <HubModelLinks
            makeSlug={hub.makeSlug ?? make}
            makeName={hub.makeName ?? ''}
            excludeModelSlug={hub.modelSlug ?? model}
          />
        </>
      }
    />
  );
}
