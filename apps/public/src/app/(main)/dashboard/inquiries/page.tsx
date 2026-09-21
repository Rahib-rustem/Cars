import type { Metadata } from 'next';
import { InquiriesView } from '@/modules/dashboard/views/InquiriesView';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    title: t('dash.inquiries'),
    robots: { index: false, follow: false },
  };
}

export default function InquiriesPage() {
  return <InquiriesView />;
}
