'use client';

import { useMemo } from 'react';
import { TRANSMISSION_LABELS, transmissionTypeKey, FUEL_TYPE_LABELS, fuelTypeKey } from '@cars/shared';
import type { FuelType, Transmission } from '@cars/types';
import { Button, cn } from '@/design-system';
import { XIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import {
  BODY_TYPE_OPTIONS,
  getActiveFilterChips,
  removeFilterGroup,
  type CarFilterValues,
} from './carFilterUtils';

interface ActiveFilterChipsProps {
  values: CarFilterValues;
  onRemove: (next: CarFilterValues) => void;
  onClearAll: () => void;
  className?: string;
}

export function ActiveFilterChips({ values, onRemove, onClearAll, className }: ActiveFilterChipsProps) {
  const { t } = useI18n();

  const chipLabels = useMemo(() => {
    const fuelLabels = Object.fromEntries(
      (Object.keys(FUEL_TYPE_LABELS) as FuelType[]).map((key) => [key, t(fuelTypeKey(key))]),
    );
    const transmissionLabels = Object.fromEntries(
      (Object.keys(TRANSMISSION_LABELS) as Transmission[]).map((key) => [
        key,
        t(transmissionTypeKey(key)),
      ]),
    );
    const conditionLabels = {
      NEW: t('listing.filters.conditionNew'),
      USED: t('listing.filters.conditionUsed'),
    };
    const bodyLabels = Object.fromEntries(
      BODY_TYPE_OPTIONS.map((o) => [o.value, t(o.labelKey as Parameters<typeof t>[0])]),
    );

    return {
      id: t('listing.filters.id'),
      make: t('car.make'),
      model: t('car.model'),
      year: t('listing.filters.year'),
      price: t('car.price'),
      mileage: t('car.mileage'),
      fuel: t('car.fuel'),
      transmission: t('car.transmission'),
      condition: t('car.condition'),
      body: t('car.body'),
      location: t('car.location'),
      availabilityInStock: t('listing.filters.availabilityInStock'),
      availabilityByOrder: t('listing.filters.availabilityByOrder'),
      credit: t('listing.filters.credit'),
      barter: t('listing.filters.barter'),
      color: t('car.color'),
      drivetrain: t('car.drivetrain'),
      engine: t('listing.filters.rangeEngine'),
      power: t('listing.filters.rangePower'),
      seats: t('car.seats'),
      market: t('listing.filters.market'),
      sellerDealers: t('listing.filters.sellerDealers'),
      sellerPrivate: t('listing.filters.sellerPrivate'),
      extras: t('listing.filters.sectionExtras'),
      noHit: t('listing.filters.noHit'),
      noPainted: t('listing.filters.noPainted'),
      noForParts: t('listing.filters.noForParts'),
      vinVerified: t('listing.filters.vinVerified'),
      doors: t('car.doors'),
      fuelLabels,
      transmissionLabels,
      conditionLabels,
      bodyLabels,
    };
  }, [t]);

  const chips = useMemo(() => getActiveFilterChips(values, chipLabels), [values, chipLabels]);

  if (chips.length === 0) return null;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-1.5 border-b border-gray-100 bg-gray-50/80 px-4 py-2 sm:px-6',
        className,
      )}
    >
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex max-w-full items-center gap-1 rounded-full border border-primary-200 bg-primary-50 py-0.5 pl-2.5 pr-1 text-xs font-medium text-primary-900"
        >
          <span className="truncate">{chip.label}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('listing.filters.removeChip', { label: chip.label })}
            onClick={() => onRemove(removeFilterGroup(values, chip.key))}
            className="h-6 w-6 shrink-0 rounded-full text-primary-700 shadow-none hover:bg-primary-100"
          >
            <XIcon size={12} />
          </Button>
        </span>
      ))}
      <Button
        type="button"
        variant="link"
        size="sm"
        onClick={onClearAll}
        className="h-auto px-1 text-xs font-semibold text-gray-600 no-underline shadow-none hover:text-gray-900"
      >
        {t('listing.filters.clearAll')}
      </Button>
    </div>
  );
}
