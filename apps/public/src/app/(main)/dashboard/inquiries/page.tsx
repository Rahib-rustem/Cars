import type { Metadata } from 'next';
import { InquiriesView } from '@/modules/dashboard/views/InquiriesView';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('dash.inquiries'),
  robots: { index: false, follow: false },
};

export default function InquiriesPage() {
  return <InquiriesView />;
}
