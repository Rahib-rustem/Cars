import type { Metadata } from 'next';
import { DealerAccountView } from '@/modules/account/views/DealerAccountView';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('dash.account'),
  robots: { index: false, follow: false },
};

export default function DashboardAccountPage() {
  return <DealerAccountView showDashboardBreadcrumb />;
}
