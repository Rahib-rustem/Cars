import type { Metadata } from 'next';
import { DashboardView } from '@/modules/dashboard/views/DashboardView';
import { getServerT } from '@/shared/i18n/getServerT';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('dash.overview'),
  robots: { index: false, follow: false },
};
}

export default function DashboardPage() {
  return <DashboardView />;
}
