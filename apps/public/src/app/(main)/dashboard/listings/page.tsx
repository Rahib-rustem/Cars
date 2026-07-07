import type { Metadata } from 'next';
import { MyListingsView } from '@/modules/dashboard/views/MyListingsView';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('dash.listings'),
  robots: { index: false, follow: false },
};

export default function MyListingsPage() {
  return <MyListingsView />;
}
