import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginView } from '@/modules/auth/views/LoginView';
import { getServerT } from '@/shared/i18n/getServerT';
import { AuthCardSkeleton } from '@cars/ui/components';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('auth.login'),
  description: 'Avtoline hesabınıza daxil olun',
  robots: { index: false, follow: false },
};
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center px-4 py-10">
          <AuthCardSkeleton />
        </div>
      }
    >
      <LoginView />
    </Suspense>
  );
}
