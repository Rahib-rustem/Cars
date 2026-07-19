import type { Metadata } from 'next';
import { ForgotPasswordView } from '@/modules/auth/views/ForgotPasswordView';
import { getServerT } from '@/shared/i18n/getServerT';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('auth.forgot.password'),
  robots: { index: false, follow: false },
};
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordView />;
}
