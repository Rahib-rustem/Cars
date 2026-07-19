import type { Metadata } from 'next';
import { MyListingsView } from '@/modules/dashboard/views/MyListingsView';
import { getServerT } from '@/shared/i18n/getServerT';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('dash.listings'),
  robots: { index: false, follow: false },
};
}

export default function MyListingsPage() {
  return <MyListingsView />;
}
