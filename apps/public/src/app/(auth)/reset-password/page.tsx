import type { Metadata } from 'next';
import { ResetPasswordView } from '@/modules/auth/views/ResetPasswordView';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('auth.reset.password'),
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function ResetPasswordPage({ searchParams }: PageProps) {
  const { token } = await searchParams;
  return <ResetPasswordView token={token ?? null} />;
}
