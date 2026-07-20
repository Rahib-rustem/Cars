'use client';

import { useCallback, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Tabs } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { BuyerLoginForm } from '../components/BuyerLoginForm';
import { DealerLoginForm } from '../components/DealerLoginForm';
import { LoginTab } from '@cars/types';

function tabFromParam(value: string | null): LoginTab {
  if (value === 'dealer' || value === LoginTab.DEALER) return LoginTab.DEALER;
  return LoginTab.BUYER;
}

function paramFromTab(tab: LoginTab): string {
  return tab === LoginTab.DEALER ? 'dealer' : 'buyer';
}

export function LoginView() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tab = useMemo(
    () => tabFromParam(searchParams.get('tab')),
    [searchParams],
  );

  const setTab = useCallback(
    (next: LoginTab) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', paramFromTab(next));
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const LOGIN_TABS = [
    { key: LoginTab.BUYER,  label: t('auth.buyer') },
    { key: LoginTab.DEALER, label: t('auth.dealer') },
  ];

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold text-gray-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white text-sm font-bold">C</span>
            Avtoline
          </Link>
          <p className="mt-2 text-sm text-gray-500">{t('auth.login.title')}</p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <Tabs
            tabs={LOGIN_TABS}
            active={tab}
            onChange={(k) => setTab(k as LoginTab)}
            className="border-b border-gray-100"
          />

          <div className="p-6">
            {tab === LoginTab.BUYER ? (
              <div className="flex flex-col gap-4">
                <div>
                  <h2 className="font-semibold text-gray-900">{t('auth.login.phone.title')}</h2>
                  <p className="mt-0.5 text-xs text-gray-400">{t('auth.login.phone.hint')}</p>
                </div>
                <BuyerLoginForm />
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div>
                  <h2 className="font-semibold text-gray-900">{t('auth.login.dealer.title')}</h2>
                  <p className="mt-0.5 text-xs text-gray-400">{t('auth.login.dealer.hint')}</p>
                </div>
                <DealerLoginForm />
              </div>
            )}
          </div>
        </div>

        {tab === LoginTab.DEALER && (
          <p className="mt-5 text-center text-sm text-gray-500">
            {t('auth.no.account')}{' '}
            <Link href="/register" className="font-medium text-primary-600 hover:underline">
              {t('auth.register.free')}
            </Link>
          </p>
        )}

        <p className="mt-4 text-center text-xs text-gray-400">
          {t('auth.terms.agree')}{' '}
          <Link href="/pages/terms-and-conditions" className="hover:underline">{t('auth.terms.link')}</Link>
          {t('auth.terms.suffix') && <>{' '}{t('auth.terms.suffix')}</>}
          {' · '}
          <Link href="/pages/privacy" className="hover:underline">{t('footer.privacy')}</Link>
        </p>
      </div>
    </div>
  );
}
