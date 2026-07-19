import type { Metadata } from 'next';
import { EditListingView } from '@/modules/dashboard/views/EditListingView';
import { getServerT } from '@/shared/i18n/getServerT';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('action.edit'),
  robots: { index: false, follow: false },
};
}

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditListingPage({ params }: Props) {
  const { id } = await params;
  return <EditListingView listingId={Number(id)} />;
}
