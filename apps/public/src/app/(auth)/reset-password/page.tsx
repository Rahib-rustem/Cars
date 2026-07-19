import type { Metadata } from 'next';
import { ResetPasswordView } from '@/modules/auth/views/ResetPasswordView';
import { getServerT } from '@/shared/i18n/getServerT';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('auth.reset.password'),
  robots: { index: false, follow: false },
};
}

interface PageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function ResetPasswordPage({ searchParams }: PageProps) {
  const { token } = await searchParams;
  return <ResetPasswordView token={token ?? null} />;
}
