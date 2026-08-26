import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildHubPageMeta, toNextMetadata } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { CatalogHubView } from '@/modules/cars/views/CatalogHubView';
import { HubYearLinks } from '@/modules/cars/components/HubYearLinks';
import { seoApi } from '@/modules/cars/services/seoApi';

interface PageProps {
  params: Promise<{ make: string; model: string; year: string }>;
  searchParams: Promise<{ page?: string }>;
}

async function loadHub(makeSlug: string, modelSlug: string, year: string) {
  try {
    return await seoApi.getModelYearHub(makeSlug, modelSlug, year);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { make, model, year } = await params;
  const sp = await searchParams;
  const hub = await loadHub(make, model, year);
  if (!hub) return { robots: { index: false, follow: false } };
  const locale = await getLocale();
  const t = await getServerT(locale);
  const title = t('seo.hub.year.title', {
    make: hub.makeName ?? '',
    model: hub.modelName ?? '',
    year: String(hub.year ?? ''),
  });
  const description = t('seo.hub.year.desc', {
    make: hub.makeName ?? '',
    model: hub.modelName ?? '',
    year: String(hub.year ?? ''),
    count: String(hub.count),
  });
  const page = Math.max(1, Number(sp.page) || 1);
  return toNextMetadata(buildHubPageMeta(title, description, hub.path, locale), {
    index: page <= 1,
    follow: true,
  });
}

export default async function YearHubPage({ params, searchParams }: PageProps) {
  const { make, model, year } = await params;
  const sp = await searchParams;
  const hub = await loadHub(make, model, year);
  if (!hub || hub.count < 1) notFound();

  const t = await getServerT();
  const page = Math.max(0, (Number(sp.page) || 1) - 1);
  const carsPage = await seoApi.getCarsPage(
    {
      make: hub.makeName ?? '',
      model: hub.modelName ?? '',
      yearMin: String(hub.year ?? ''),
      yearMax: String(hub.year ?? ''),
    },
    page,
  );
  const h1 = t('seo.hub.year.title', {
    make: hub.makeName ?? '',
    model: hub.modelName ?? '',
    year: String(hub.year ?? ''),
  });
  const makePath = `/elanlar/marka/${hub.makeSlug}`;
  const modelPath = `/elanlar/marka/${hub.makeSlug}/${hub.modelSlug}`;

  return (
    <CatalogHubView
      hub={hub}
      carsPage={carsPage}
      basePath={hub.path}
      h1={h1}
      breadcrumbs={[
        { name: t('nav.cars'), path: '/elanlar' },
        { name: hub.makeName ?? '', path: makePath },
        { name: hub.modelName ?? '', path: modelPath },
        { name: String(hub.year ?? ''), path: hub.path },
      ]}
      relatedLinks={
        <HubYearLinks
          makeSlug={hub.makeSlug ?? make}
          modelSlug={hub.modelSlug ?? model}
          modelName={hub.modelName ?? ''}
          excludeYear={hub.year ?? Number(year)}
        />
      }
    />
  );
}
