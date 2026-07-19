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

export default function PublicCreateListingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <CreateListingView wideMediaStep />
    </div>
  );
}
