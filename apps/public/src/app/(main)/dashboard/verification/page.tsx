import type { Metadata } from 'next';
import { SalonVerificationView } from '@/modules/dashboard/views/SalonVerificationView';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('dash.verify.title'),
  robots: { index: false, follow: false },
};

export default function SalonVerificationPage() {
  return <SalonVerificationView />;
}
