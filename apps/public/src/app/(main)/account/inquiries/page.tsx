import type { Metadata } from 'next';
import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { BuyerInquiriesView } from '@/modules/account/views/BuyerInquiriesView';
import { InquiriesLayoutSkeleton } from '@/design-system';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    title: t('account.inquiries'),
    robots: { index: false, follow: false },
  };
}

export default function AccountInquiriesPage() {
  return (
    <AuthGuard roles={['BUYER', 'DEALER', 'ADMIN']} fallback={<InquiriesLayoutSkeleton />}>
      <BuyerInquiriesView />
    </AuthGuard>
  );
}
