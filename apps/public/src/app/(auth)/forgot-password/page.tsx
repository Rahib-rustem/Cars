import type { Metadata } from 'next';
import { ForgotPasswordView } from '@/modules/auth/views/ForgotPasswordView';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('auth.forgot.password'),
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordView />;
}
