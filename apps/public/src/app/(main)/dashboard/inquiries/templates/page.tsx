import type { Metadata } from 'next';
import { ReplyTemplatesView } from '@/modules/dashboard/views/ReplyTemplatesView';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    title: t('dash.tpl.title'),
    robots: { index: false, follow: false },
  };
}

export default function ReplyTemplatesPage() {
  return <ReplyTemplatesView />;
}
