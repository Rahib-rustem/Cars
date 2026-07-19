import type { Metadata } from 'next';
import { BuyerInquiriesView } from '@/modules/account/views/BuyerInquiriesView';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    title: t('account.inquiries'),
    robots: { index: false, follow: false },
  };
}

export default function AccountInquiriesPage() {
  return <BuyerInquiriesView />;
}
