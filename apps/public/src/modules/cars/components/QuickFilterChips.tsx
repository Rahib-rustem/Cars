'use client';

import { PUBLIC_ORDER_LISTINGS_ENABLED } from '@cars/shared/product';
import { cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { FilterChipToggle } from './PrimaryFilterFields';
import type { CarFilterValues } from './carFilterUtils';

interface QuickFilterChipsProps {
  values: CarFilterValues;
  setValues: React.Dispatch<React.SetStateAction<CarFilterValues>>;
  onToggleCredit: () => void;
  onToggleBarter: () => void;
  /** Even chip widths inside a 2-col mobile sheet row */
  spread?: boolean;
  className?: string;
}

/** Fast toggles — condition, availability, credit, barter — shared by desktop bar and mobile sheet. */
export function QuickFilterChips({
  values,
  setValues,
  onToggleCredit,
  onToggleBarter,
  spread = false,
  className,
}: QuickFilterChipsProps) {
  const { t } = useI18n();

  const toggleCondition = (next: 'NEW' | 'USED') => {
    setValues((prev) => {
      const updated = { ...prev };
      if (prev.condition === next) delete updated.condition;
      else updated.condition = next;
      return updated;
    });
  };

  const toggleAvailability = (next: 'true' | 'false') => {
    setValues((prev) => {
      const updated = { ...prev };
      if (prev.availableByOrder === next) delete updated.availableByOrder;
      else updated.availableByOrder = next;
      return updated;
    });
  };

  const chipClass = spread ? 'min-w-0 flex-1 basis-0 justify-center' : undefined;
  const rowClass = spread
    ? 'grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:gap-1.5'
    : 'flex flex-wrap gap-1.5';

  // Three separate groups, not one flat row of six — condition, availability
  // and financing are different filter dimensions, and running them
  // together as a single undivided grid read as one undifferentiated block.
  return (
    <div className={cn('space-y-2.5', className)}>
      <div className={rowClass} role="group" aria-label={t('listing.filters.condition')}>
        <FilterChipToggle
          size="md"
          spread={spread}
          className={chipClass}
          active={values.condition === 'NEW'}
          onClick={() => toggleCondition('NEW')}
        >
          {t('listing.filters.conditionNew')}
        </FilterChipToggle>
        <FilterChipToggle
          size="md"
          spread={spread}
          className={chipClass}
          active={values.condition === 'USED'}
          onClick={() => toggleCondition('USED')}
        >
          {t('listing.filters.conditionUsed')}
        </FilterChipToggle>
      </div>

      {PUBLIC_ORDER_LISTINGS_ENABLED ? (
        <div className={rowClass} role="group" aria-label={t('listing.filters.availability')}>
          <FilterChipToggle
            size="md"
            spread={spread}
            className={chipClass}
            active={values.availableByOrder === 'false'}
            onClick={() => toggleAvailability('false')}
          >
            {t('listing.filters.availabilityInStock')}
          </FilterChipToggle>
          <FilterChipToggle
            size="md"
            spread={spread}
            className={chipClass}
            active={values.availableByOrder === 'true'}
            onClick={() => toggleAvailability('true')}
          >
            {t('listing.filters.availabilityByOrder')}
          </FilterChipToggle>
        </div>
      ) : null}

      <div className={rowClass} role="group" aria-label={t('listing.filters.financing')}>
        <FilterChipToggle
          size="md"
          spread={spread}
          className={chipClass}
          active={values.creditAvailable === 'true'}
          onClick={onToggleCredit}
        >
          {t('listing.filters.credit')}
        </FilterChipToggle>
        <FilterChipToggle
          size="md"
          spread={spread}
          className={chipClass}
          active={values.barterPossible === 'true'}
          onClick={onToggleBarter}
        >
          {t('listing.filters.barter')}
        </FilterChipToggle>
      </div>
    </div>
  );
}
