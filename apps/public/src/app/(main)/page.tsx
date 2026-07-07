import type { Metadata } from 'next';
import { HomepageView } from '@/modules/homepage/views/HomepageView';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { websiteSchema, absoluteUrl } from '@cars/shared/seo';

export const metadata: Metadata = {
  title: 'Cars.az — Avtomobil alqı-satqısı',
  description: 'Azərbaycanda ən böyük avtomobil elanları platforması. AI dəstəkli qiymət analizi ilə ən yaxşı sövdəni tapın.',
  alternates: { canonical: absoluteUrl('/') },
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={websiteSchema()} />
      <HomepageView />
    </>
  );
}
