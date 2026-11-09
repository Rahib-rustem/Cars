import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  DealerDetailView,
  getDealer,
  getDealerMakes,
  resolveDealerMake,
} from '@/modules/dealers/views/DealerDetailView';
import { buildDealerMakePageMeta, toNextMetadata } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';

interface PageProps {
  params: Promise<{ slug: string; marka: string }>;
  searchParams: Promise<Record<string, string>>;
}

/** Salon × make (e.g. /avtosalonlar/baku-motors/toyota): the salon's live stock of one brand.
 * A make the salon has no live listing of is a 404, never an empty indexable page. */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, marka } = await params;
  const dealer = await getDealer(slug);
  const make = dealer ? resolveDealerMake(await getDealerMakes(dealer.id), marka) : null;
  if (!dealer || !make) {
    const t = await getServerT();
    return { title: t('common.noResults'), robots: { index: false, follow: false } };
  }
  return toNextMetadata(buildDealerMakePageMeta(dealer, make.make, make.count));
}

export default async function DealerMakePage({ params, searchParams }: PageProps) {
  const { slug, marka } = await params;
  if (!marka) notFound();
  const query = await searchParams;
  return <DealerDetailView slug={slug} makeSlug={marka} searchParams={query} />;
}
