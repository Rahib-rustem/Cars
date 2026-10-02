import type { Metadata } from 'next';
import { getServerT } from '@/shared/i18n/getServerT';
import { InquiriesUnreadProvider } from '@/modules/account/contexts/InquiriesUnreadContext';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('account.title'),
  robots: { index: false, follow: false },
};
}

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <InquiriesUnreadProvider>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {children}
      </div>
    </InquiriesUnreadProvider>
  );
}
