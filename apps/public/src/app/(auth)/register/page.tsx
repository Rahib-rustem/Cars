import type { Metadata } from 'next';
import { RegisterView } from '@/modules/auth/views/RegisterView';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

export const metadata: Metadata = {
  title: t('auth.register'),
  description: 'Cars.az-da diler kimi qeydiyyatdan keçin',
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return <RegisterView />;
}
