import type { Metadata } from 'next';
import { HomepageView } from '@/modules/homepage/views/HomepageView';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { websiteSchema, absoluteUrl } from '@cars/shared/seo';

export const metadata: Metadata = {
  title: 'Avtoline — Avtomobil alqı-satqısı',
  description: 'Azərbaycanda ən böyük avtomobil elanları platforması. AI dəstəkli qiymət analizi ilə ən yaxşı sövdəni tapın.',
  alternates: { canonical: absoluteUrl('/') },
};

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function HomePage({ searchParams }: PageProps) {
  const params = await searchParams;
  return (
    <>
      <JsonLd data={websiteSchema()} />
      <HomepageView searchParams={params} />
    </>
  );
}
