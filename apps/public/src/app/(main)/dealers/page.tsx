import type { Metadata } from 'next';
import { DealersListView } from '@/modules/dealers/views/DealersListView';
import { absoluteUrl } from '@cars/shared/seo';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('dealers.page.title'),
  description: t('dealers.page.desc'),
  alternates: { canonical: absoluteUrl('/dealers') },
  robots: { index: true, follow: true },
};

interface PageProps {
  searchParams: Promise<Record<string, string>>;
}

export default async function DealersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  return <DealersListView searchParams={params} />;
}
