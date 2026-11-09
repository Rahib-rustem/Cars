import type { Metadata } from 'next';
import { TeamInvitationsView } from '@/modules/dashboard/views/TeamInvitationsView';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return { title: t('invite.title'), robots: { index: false, follow: false } };
}

export default function TeamInvitationsPage() {
  return <TeamInvitationsView />;
}
