import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginView } from '@/modules/auth/views/LoginView';
import { getT } from '@cars/shared/i18n';
import { PageLoader } from '@cars/ui/components';

const t = getT('az');

export const metadata: Metadata = {
  title: t('auth.login'),
  description: 'Cars.az hesabınıza daxil olun',
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <LoginView />
    </Suspense>
  );
}
