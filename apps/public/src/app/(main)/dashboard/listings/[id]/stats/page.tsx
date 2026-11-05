import type { Metadata } from 'next';
import { ListingStatsView } from '@/modules/dashboard/views/ListingStatsView';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    title: t('dash.stats.listingTitle'),
    robots: { index: false, follow: false },
  };
}

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ListingStatsPage({ params }: Props) {
  const { id } = await params;
  return <ListingStatsView listingId={Number(id)} />;
}
