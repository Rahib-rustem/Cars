import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildHubPageMeta, toNextMetadata } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { CatalogHubView } from '@/modules/cars/views/CatalogHubView';
import { HubModelLinks } from '@/modules/cars/components/HubModelLinks';
import { seoApi } from '@/modules/cars/services/seoApi';

interface PageProps {
  params: Promise<{ make: string }>;
  searchParams: Promise<{ page?: string }>;
}

async function loadHub(makeSlug: string) {
  try {
    return await seoApi.getMakeHub(makeSlug);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { make } = await params;
  const sp = await searchParams;
  const hub = await loadHub(make);
  if (!hub) return { robots: { index: false, follow: false } };
  const locale = await getLocale();
  const t = await getServerT(locale);
  const title = t('seo.hub.make.title', { make: hub.makeName ?? hub.name });
  const description = t('seo.hub.make.desc', {
    make: hub.makeName ?? hub.name,
    count: String(hub.count),
  });
  const page = Math.max(1, Number(sp.page) || 1);
  return toNextMetadata(buildHubPageMeta(title, description, hub.path, locale), {
    index: page <= 1,
    follow: true,
  });
}

export default async function MakeHubPage({ params, searchParams }: PageProps) {
  const { make } = await params;
  const sp = await searchParams;
  const hub = await loadHub(make);
  if (!hub || hub.count < 1) notFound();

  const t = await getServerT();
  const page = Math.max(0, (Number(sp.page) || 1) - 1);
  const carsPage = await seoApi.getCarsPage({ make: hub.makeName ?? hub.name }, page);
  const h1 = t('seo.hub.make.title', { make: hub.makeName ?? hub.name });

  return (
    <CatalogHubView
      hub={hub}
      carsPage={carsPage}
      basePath={hub.path}
      h1={h1}
      breadcrumbs={[
        { name: t('nav.cars'), path: '/elanlar' },
        { name: hub.makeName ?? hub.name, path: hub.path },
      ]}
      relatedLinks={
        <HubModelLinks
          makeSlug={hub.makeSlug ?? hub.slug}
          makeName={hub.makeName ?? hub.name}
        />
      }
    />
  );
}
