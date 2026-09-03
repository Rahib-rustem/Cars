'use client';

import Link from 'next/link';
import { Button } from '@/design-system';
import { BuildingIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';

/**
 * Entry banner at the top of the Avto xidmətlər catalog. Only Avtosalon is live, so the
 * banner speaks about that one concrete thing — "open your showroom" — and mentions the
 * other categories as a muted "coming soon" line rather than equal-weight options. A dealer
 * who already has a page gets a link to their dashboard instead.
 */
export function AutoServicesBanner() {
  const { t } = useI18n();
  const { user } = useAuth();

  const isDealer = user?.role === 'DEALER';
  const cta = isDealer
    ? { label: t('autoServices.cta.dashboard'), href: '/dashboard' }
    : { label: t('autoServices.banner.cta'), href: '/avtosalonlar/qosul' };

  return (
    <div className="overflow-hidden rounded-2xl bg-gray-900 text-white">
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex gap-4">
          <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 sm:flex">
            <BuildingIcon size={22} className="text-white" />
          </span>
          <div className="min-w-0 space-y-2">
            <p className="text-base font-bold sm:text-lg">{t('autoServices.banner.title')}</p>
            <p className="max-w-prose text-sm leading-relaxed text-white/80">
              {t('autoServices.banner.desc')}
            </p>
            <p className="flex items-center gap-1.5 text-xs text-white/50">
              <span className="inline-block h-1 w-1 rounded-full bg-white/40" aria-hidden />
              {t('autoServices.banner.soon')}
            </p>
          </div>
        </div>
        <Button
          asChild
          size="lg"
          className="shrink-0 self-start bg-white font-semibold text-gray-900 hover:bg-white/90 sm:self-center"
        >
          <Link href={cta.href}>{cta.label} →</Link>
        </Button>
      </div>
    </div>
  );
}
