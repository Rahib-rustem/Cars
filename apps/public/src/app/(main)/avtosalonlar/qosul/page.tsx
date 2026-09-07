import type { Metadata } from 'next';
import { BusinessApplicationView } from '@/modules/dashboard/views/BusinessApplicationView';
import { getServerT } from '@/shared/i18n/getServerT';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
    title: t('business.title'),
    robots: { index: false, follow: false },
  };
}

/**
 * Open to everyone — a guest fills the form and confirms a mobile number via OTP at
 * submit (same pattern as guest listing creation). Authenticated users get their
 * account phone pre-filled and read-only. The view renders the PENDING / REJECTED /
 * APPROVED state itself.
 */
export default function ShowroomJoinPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <BusinessApplicationView />
    </div>
  );
}
