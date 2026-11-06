import type { Metadata } from 'next';
import { TeamView } from '@/modules/dashboard/views/TeamView';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return { title: t('dash.team.title'), robots: { index: false, follow: false } };
}

export default function TeamPage() {
  return <TeamView />;
}
