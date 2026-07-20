'use client';

import Link from 'next/link';
import { BadgeCheckIcon, SparkleIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { DealerRegisterForm } from '../components/DealerRegisterForm';
import type { TranslationKey } from '@cars/shared/i18n';

interface Benefit {
  iconKey: 'ai' | 'badge' | 'price' | 'labels';
  titleKey: TranslationKey;
  descKey:  TranslationKey;
}

const BENEFIT_DEFINITIONS: Benefit[] = [
  { iconKey: 'ai',     titleKey: 'register.benefit.ai',          descKey: 'register.benefit.ai.desc' },
  { iconKey: 'badge',  titleKey: 'register.benefit.badge',       descKey: 'register.benefit.badge.desc' },
  { iconKey: 'price',  titleKey: 'register.benefit.price',       descKey: 'register.benefit.price.desc' },
  { iconKey: 'labels', titleKey: 'register.benefit.labels',      descKey: 'register.benefit.labels.desc' },
];

function BenefitIcon({ iconKey }: { iconKey: Benefit['iconKey'] }) {
  if (iconKey === 'badge' || iconKey === 'labels') return <BadgeCheckIcon size={16} />;
  return <SparkleIcon size={16} />;
}

export function RegisterView() {
  const { t } = useI18n();

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-start bg-gray-50 px-4 py-12">
      <div className="mx-auto flex w-full max-w-4xl gap-10">
        <aside className="hidden w-80 shrink-0 lg:block">
          <div className="sticky top-24">
            <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold text-gray-900">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white text-sm font-bold">C</span>
              Avtoline
            </Link>
            <h2 className="mt-6 text-xl font-bold text-gray-900">{t('register.dealer.title')}</h2>
            <p className="mt-2 text-sm text-gray-500">{t('register.dealer.desc')}</p>

            <ul className="mt-8 flex flex-col gap-4">
              {BENEFIT_DEFINITIONS.map((b) => (
                <li key={b.titleKey} className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                    <BenefitIcon iconKey={b.iconKey} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{t(b.titleKey)}</p>
                    <p className="text-xs text-gray-400">{t(b.descKey)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="flex-1">
          <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
            <h1 className="text-xl font-bold text-gray-900">{t('auth.register.title')}</h1>
            <p className="mt-1 text-sm text-gray-400">{t('auth.register.hint')}</p>
            <div className="mt-6">
              <DealerRegisterForm />
            </div>
            <p className="mt-6 text-center text-xs text-gray-400">
              {t('auth.terms.agree')}{' '}
              <Link href="/pages/terms-and-conditions" className="hover:underline">{t('auth.terms.link')}</Link>
              {t('auth.terms.suffix') && <>{' '}{t('auth.terms.suffix')}</>}
              {' · '}
              <Link href="/pages/privacy" className="hover:underline">{t('footer.privacy')}</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
