'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PUBLIC_ORDER_LISTINGS_ENABLED } from '@cars/shared/product';
import { stripLocalePrefix } from '@cars/shared/seo/localeUrl';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { SegmentedControl } from './PrimaryFilterFields';
import {
  AVAILABILITY_OPTIONS,
  applyAvailabilityFilter,
  normalizeFilterParams,
  recordFromSearchParams,
  resolveFilterHref,
} from './carFilterUtils';

function catalogBasePath(path: string): '/' | '/elanlar' {
  return path === '/' ? '/' : '/elanlar';
}

/** Home + listing index — desktop header only; mobile uses the filter sheet. */
export function isAvailabilityHeaderPath(pathname: string): boolean {
  const { path } = stripLocalePrefix(pathname);
  return path === '/' || path === '/elanlar';
}

export function AvailabilityHeaderControl() {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const { t, locale } = useI18n();

  if (!PUBLIC_ORDER_LISTINGS_ENABLED || !isAvailabilityHeaderPath(pathname)) return null;

  const { path } = stripLocalePrefix(pathname);
  const values = normalizeFilterParams(recordFromSearchParams(searchParams.entries()));
  const current = values.availableByOrder ?? '';
  const options = AVAILABILITY_OPTIONS.map((o) => ({
    value: o.value,
    label: t(o.labelKey),
  }));

  function onChange(next: string) {
    const href = resolveFilterHref(
      catalogBasePath(path),
      applyAvailabilityFilter(values, next),
    );
    router.push(localizeHref(locale, href));
  }

  return (
    <SegmentedControl
      plain
      size="sm"
      ariaLabel={t('listing.filters.availability')}
      className="overflow-visible"
      value={current}
      onChange={onChange}
      options={options}
    />
  );
}
