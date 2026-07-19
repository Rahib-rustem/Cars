import type { Metadata } from 'next';
import { DealerAccountView } from '@/modules/account/views/DealerAccountView';
import { getServerT } from '@/shared/i18n/getServerT';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('dash.account'),
  robots: { index: false, follow: false },
};
}

export default function DashboardAccountPage() {
  return <DealerAccountView showDashboardBreadcrumb />;
}
