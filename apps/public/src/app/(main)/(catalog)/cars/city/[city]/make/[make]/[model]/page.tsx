import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildHubPageMeta, toNextMetadata } from '@cars/shared/seo';
import { DEFAULT_LOCALE } from '@cars/shared/i18n/runtime';
import { getServerT } from '@/shared/i18n/getServerT';
import { CatalogHubView } from '@/modules/cars/views/CatalogHubView';
import { seoApi } from '@/modules/cars/services/seoApi';

interface PageProps {
  params: Promise<{ city: string; make: string; model: string }>;
}

// True static generation (not just SSR + fetch cache): this page never reads searchParams,
// cookies() or headers() — unlike the sibling make/model/city hub pages, which call
// getLocale() internally and are therefore forced dynamic by Next.js regardless of any
// revalidate setting (see docs/SEO_TODO.md, 2026-09-18 "getLocale()/headers() hissəsi HƏLƏ
// açıqdır" — fixing that for every hub page needs an app/[locale]/... restructure across
// ~20 files, deliberately deferred). This one route is scoped to the default locale only,
// on purpose, so it can skip getLocale() and actually pre-render to static HTML.
export const revalidate = 3600;

async function loadHub(citySlug: string, makeSlug: string, modelSlug: string) {
  try {
    return await seoApi.getCityModelHub(citySlug, makeSlug, modelSlug);
  } catch {
    return null;
  }
}

/** Pre-renders every city×make×model combo that currently has real listings. Next.js falls
 * back to on-demand static generation (default dynamicParams=true) for any combo that
 * appears later (e.g. from an import run) without needing a full redeploy. */
export async function generateStaticParams() {
  try {
    const { cityModels } = await seoApi.getLandings();
    return cityModels
      .filter((e) => e.citySlug && e.makeSlug && e.modelSlug)
      .map((e) => ({ city: e.citySlug!, make: e.makeSlug!, model: e.modelSlug! }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { city, make, model } = await params;
  const hub = await loadHub(city, make, model);
  if (!hub) return { robots: { index: false, follow: false } };
  const t = await getServerT(DEFAULT_LOCALE);
  const title = t('seo.hub.cityModel.title', {
    city: hub.cityName ?? '',
    make: hub.makeName ?? '',
    model: hub.modelName ?? '',
  });
  const description = t('seo.hub.cityModel.desc', {
    city: hub.cityName ?? '',
    make: hub.makeName ?? '',
    model: hub.modelName ?? '',
    count: String(hub.count),
  });
  return toNextMetadata(buildHubPageMeta(title, description, hub.path, DEFAULT_LOCALE), {
    index: true,
    follow: true,
  });
}

export default async function CityModelHubPage({ params }: PageProps) {
  const { city, make, model } = await params;
  const hub = await loadHub(city, make, model);
  if (!hub || hub.count < 1) notFound();

  const t = await getServerT(DEFAULT_LOCALE);
  const carsPage = await seoApi.getCarsPage(
    { location: hub.cityName ?? '', make: hub.makeName ?? '', model: hub.modelName ?? '' },
    0,
  );
  const h1 = t('seo.hub.cityModel.title', {
    city: hub.cityName ?? '',
    make: hub.makeName ?? '',
    model: hub.modelName ?? '',
  });
  const cityPath = `/elanlar/sheher/${hub.citySlug}`;
  const makePath = `/elanlar/marka/${hub.makeSlug}`;

  return (
    <CatalogHubView
      hub={hub}
      carsPage={carsPage}
      basePath={hub.path}
      h1={h1}
      locale={DEFAULT_LOCALE}
      breadcrumbs={[
        { name: t('nav.cars'), path: '/elanlar' },
        { name: hub.cityName ?? '', path: cityPath },
        { name: hub.makeName ?? '', path: makePath },
        { name: hub.modelName ?? '', path: hub.path },
      ]}
    />
  );
}
