import type { Metadata } from 'next';
import { EditListingView } from '@/modules/dashboard/views/EditListingView';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('action.edit'),
  robots: { index: false, follow: false },
};

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditListingPage({ params }: Props) {
  const { id } = await params;
  return <EditListingView listingId={Number(id)} />;
}
