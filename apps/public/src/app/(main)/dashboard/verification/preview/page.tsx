import type { Metadata } from 'next';
import { SalonPreviewView } from '@/modules/dashboard/views/SalonPreviewView';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    title: t('dash.salon.preview.title'),
    robots: { index: false, follow: false },
  };
}

export default function SalonPreviewPage() {
  return <SalonPreviewView />;
}
