'use client';

import Link from 'next/link';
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
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-primary-100 bg-primary-50/50 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <BuildingIcon size={18} className="shrink-0 text-primary-600" />
        <p className="text-sm font-medium text-gray-800">{t('autoServices.banner.title')}</p>
      </div>
      <Link href={cta.href} className="inline-flex min-h-9 items-center gap-1 rounded-md text-sm font-semibold text-primary-700 hover:text-primary-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600">
        {cta.label}<span aria-hidden> →</span>
      </Link>
    </div>
  );
}
