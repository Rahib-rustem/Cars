import type { Metadata } from 'next';
import { CreateListingView } from '@/modules/dashboard/views/CreateListingView';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('nav.post'),
  robots: { index: false, follow: false },
};

export default function PublicCreateListingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <CreateListingView wideMediaStep />
    </div>
  );
}
