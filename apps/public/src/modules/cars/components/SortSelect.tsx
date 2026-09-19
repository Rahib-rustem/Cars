'use client';

import { useRouter } from 'next/navigation';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { ChevronDownIcon } from '@cars/ui/icons';
import { resolveFilterHref } from './carFilterUtils';

interface SortSelectProps {
  /** Current `sort` value, e.g. '' (default/newest) | 'price,asc' | ... */
  value: string;
  basePath: string;
  filterParams: Record<string, string>;
}

/** Sort dropdown next to the results count — mirrors the option set the backend
 * whitelists (CatalogSort.OPTIONS on both web's and mobile's catalog endpoints). */
export function SortSelect({ value, basePath, filterParams }: SortSelectProps) {
  const router = useRouter();
  const { t, locale } = useI18n();

  const options: { value: string; label: string }[] = [
    { value: '', label: t('listing.sort.newest') },
    { value: 'price,asc', label: t('listing.sort.priceAsc') },
    { value: 'price,desc', label: t('listing.sort.priceDesc') },
    { value: 'year,desc', label: t('listing.sort.yearDesc') },
    { value: 'mileage,asc', label: t('listing.sort.mileageAsc') },
  ];

  return (
    <div className="relative shrink-0">
      <select
        aria-label={t('listing.sort.label')}
        value={value}
        onChange={(e) => {
          const next = { ...filterParams, sort: e.target.value };
          router.push(localizeHref(locale, resolveFilterHref(basePath, next)));
        }}
        className="h-7 appearance-none rounded-lg border border-gray-200 bg-white py-0 pl-2.5 pr-7 text-xs font-medium text-gray-700 focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600/40"
      >
        {options.map((opt) => (
          <option key={opt.value || 'newest'} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon
        size={12}
        className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-gray-400"
        aria-hidden
      />
    </div>
  );
}
