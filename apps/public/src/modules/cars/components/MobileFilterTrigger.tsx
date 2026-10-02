'use client';

import { cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useCatalogFilterSheet } from '@/shared/contexts/CatalogFilterSheetContext';
import { FilterIcon } from '@cars/ui/icons';

/** Opens the mobile filter sheet — shared by the main catalog's results row
 * (`CarsListingInfinite`) and the SEO hub pages (`CatalogHubView`), which
 * used to have no way back into filtering at all beyond a breadcrumb link
 * that threw away whatever make/model/city/year the user had landed on. */
export function MobileFilterTrigger({ className }: { className?: string }) {
  const { t } = useI18n();
  const { setOpen, activeCount } = useCatalogFilterSheet();

  const active = activeCount > 0;

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={cn(
        'flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-sm font-medium transition-colors lg:hidden',
        active
          ? 'border-primary-300 bg-primary-50 text-primary-800'
          : 'border-gray-200 bg-white text-gray-700',
        className,
      )}
    >
      <FilterIcon size={16} className={active ? 'text-primary-600' : 'text-gray-500'} />
      {t('action.filter')}
      {active && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-600 px-1 text-[11px] font-bold leading-none text-white">
          {activeCount}
        </span>
      )}
    </button>
  );
}
