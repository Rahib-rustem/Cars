import type { Metadata } from 'next';
import { ImportListingsView } from '@/modules/dashboard/views/ImportListingsView';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    title: t('dash.import.title'),
    robots: { index: false, follow: false },
  };
}

export default function ImportListingsPage() {
  return <ImportListingsView />;
}
