import type { Metadata } from 'next';
import { SalonVerificationView } from '@/modules/dashboard/views/SalonVerificationView';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    title: t('dash.salon.nav'),
    robots: { index: false, follow: false },
  };
}

export default function SalonVerificationPage() {
  return <SalonVerificationView />;
}
