import type { Metadata } from 'next';
import { RegisterView } from '@/modules/auth/views/RegisterView';
import { getServerT } from '@/shared/i18n/getServerT';


export async function generateMetadata(): Promise<Metadata> {
  const t = await getServerT();
  return {
  title: t('auth.register'),
  description: 'Avtoline-da diler kimi qeydiyyatdan keçin',
  robots: { index: false, follow: false },
};
}

export default function RegisterPage() {
  return <RegisterView />;
}
