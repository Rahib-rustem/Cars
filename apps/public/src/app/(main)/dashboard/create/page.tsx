import type { Metadata } from 'next';
import { CreateListingView } from '@/modules/dashboard/views/CreateListingView';
import { getServerT } from '@/shared/i18n/getServerT';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('nav.post'),
  robots: { index: false, follow: false },
};
}

export default function CreateListingPage() {
  return <CreateListingView successPath="/dashboard/listings" />;
}
