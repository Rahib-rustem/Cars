'use client';

import Link from 'next/link';
import { useI18n } from '@/shared/contexts/I18nContext';
import { BuyerLoginForm } from '../components/BuyerLoginForm';

export function LoginView() {
  const { t } = useI18n();

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] items-start justify-center px-4 py-6 sm:items-center sm:py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-semibold text-gray-900">{t('auth.login.title')}</h1>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="p-6">
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-semibold text-gray-900">{t('auth.login.phone.title')}</h2>
                <p className="mt-0.5 text-xs text-gray-400">{t('auth.login.phone.hint')}</p>
              </div>
              <BuyerLoginForm />
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-gray-400">
          {t('auth.terms.agree')}{' '}
          <Link href="/sehifeler/istifade-shertleri" className="hover:underline">{t('auth.terms.link')}</Link>
          {t('auth.terms.suffix') && <>{' '}{t('auth.terms.suffix')}</>}
          {' · '}
          <Link href="/sehifeler/mexfilik" className="hover:underline">{t('footer.privacy')}</Link>
        </p>
      </div>
    </div>
  );
}
