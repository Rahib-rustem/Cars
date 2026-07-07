import type { Metadata } from 'next';
import { DashboardView } from '@/modules/dashboard/views/DashboardView';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('dash.overview'),
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return <DashboardView />;
}
