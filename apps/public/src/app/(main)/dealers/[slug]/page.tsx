import type { Metadata } from 'next';
import { DealerDetailView, getDealer } from '@/modules/dealers/views/DealerDetailView';
import { buildDealerPageMeta, toNextMetadata } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';


interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string>>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const dealer = await getDealer(slug);
  if (!dealer) {
    const t = await getServerT();
    return { title: t('common.noResults'), robots: { index: false, follow: false } };
  }
  return toNextMetadata(buildDealerPageMeta(dealer));
}

export default async function DealerDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;
  return <DealerDetailView slug={slug} searchParams={query} />;
}
