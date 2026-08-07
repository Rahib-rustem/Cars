import type { Metadata } from 'next';
import { BusinessApplicationView } from '@/modules/dashboard/views/BusinessApplicationView';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    title: t('importer.title'),
    robots: { index: false, follow: false },
  };
}

/** Existing Showroom dealer applying to additionally become an Importer. */
export default function ImporterApplicationPage() {
  return <BusinessApplicationView fixedType="IMPORTER" />;
}
