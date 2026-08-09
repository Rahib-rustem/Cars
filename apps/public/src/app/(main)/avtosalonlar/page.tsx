import type { Metadata } from 'next';
import { DealersListView } from '@/modules/dealers/views/DealersListView';
import { absoluteUrl } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    title: t('dealers.page.title'),
    description: t('dealers.page.desc'),
    alternates: { canonical: absoluteUrl('/avtosalonlar') },
    robots: { index: true, follow: true },
  };
}

interface PageProps {
  searchParams: Promise<Record<string, string>>;
}

export default async function AvtosalonlarPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return <DealersListView searchParams={params} />;
}
