import type { Metadata } from 'next';
import { HomepageView } from '@/modules/homepage/views/HomepageView';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { absoluteUrl, defaultOgImage, organizationSchema, websiteSchema } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';
import {
  catalogQuerySeoPolicy,
  normalizeFilterParams,
} from '@/modules/cars/components/carFilterUtils';

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const t = await getServerT();
  const title = t('home.meta.title');
  const description = t('home.meta.description');
  const og = defaultOgImage(title);
  const values = normalizeFilterParams(await searchParams);
  const { canonicalPath, index } = catalogQuerySeoPolicy(values, '/');
  const canonical = absoluteUrl(canonicalPath);

  return {
    title,
    description,
    alternates: { canonical },
    robots: { index, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      images: [og],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [og.url],
    },
  };
}

export default async function HomePage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <>
      <JsonLd data={[organizationSchema(), websiteSchema()]} />
      <HomepageView searchParams={params} />
    </>
  );
}
