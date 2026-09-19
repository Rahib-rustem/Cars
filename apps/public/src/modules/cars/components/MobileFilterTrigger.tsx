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

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={cn(
        'flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-gray-200 bg-white px-2 text-xs font-medium text-gray-700 lg:hidden',
        className,
      )}
    >
      <FilterIcon size={12} />
      {t('action.filter')}
      {activeCount > 0 ? ` (${activeCount})` : ''}
    </button>
  );
}
