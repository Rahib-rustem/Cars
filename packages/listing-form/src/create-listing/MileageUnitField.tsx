'use client';

import { Button, Input, cn } from '@cars/ui';
import {
  formatGroupedDigits,
  kmToMiles,
  milesToKm,
  parseGroupedDigits,
} from '@cars/shared';
import { useListingFormI18n } from '../env/ListingFormEnv';

export type MileageUnit = 'km' | 'mi';

const UNITS: MileageUnit[] = ['km', 'mi'];

interface Props {
  /** Canonical mileage in kilometres (what we send to the API). */
  mileageKm: string;
  unit: MileageUnit;
  error?: string;
  onMileageKmChange: (mileageKm: string) => void;
  onUnitChange: (unit: MileageUnit) => void;
  className?: string;
}

/**
 * Mileage input with km / mil (AZ) · mi (EN) toggle — same pattern as PriceCurrencyField.
 * Stored value is always km.
 */
export function MileageUnitField({
  mileageKm,
  unit,
  error,
  onMileageKmChange,
  onUnitChange,
  className,
}: Props) {
  const { t } = useListingFormI18n();

  const displayValue =
    mileageKm === ''
      ? ''
      : unit === 'mi'
        ? String(kmToMiles(Number(mileageKm)))
        : mileageKm;

  function handleValueChange(raw: string) {
    const digits = parseGroupedDigits(raw);
    if (digits === '') {
      onMileageKmChange('');
      return;
    }
    if (unit === 'mi') {
      onMileageKmChange(String(milesToKm(Number(digits))));
      return;
    }
    onMileageKmChange(digits);
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <p className="text-sm font-medium text-gray-700">{t('car.mileage')}</p>
      <div className="relative">
        <Input
          type="text"
          inputMode="numeric"
          placeholder={formatGroupedDigits(t('listing.placeholder.mileage'))}
          value={formatGroupedDigits(displayValue)}
          onChange={(e) => handleValueChange(e.target.value)}
          error={error}
          className="pr-[7.5rem]"
        />
        <div
          className="absolute right-1.5 top-0 z-10 flex h-10 items-center"
          role="group"
          aria-label={t('listing.mileage.unit')}
        >
          <div className="inline-flex rounded-md border border-gray-200 bg-gray-50 p-0.5 shadow-sm">
            {UNITS.map((code) => (
              <Button
                key={code}
                type="button"
                size="sm"
                variant={unit === code ? 'primary' : 'ghost'}
                className={cn(
                  'h-7 min-w-[2.5rem] px-1.5 text-[11px] font-semibold',
                  unit !== code && 'text-gray-600 hover:bg-white',
                )}
                onClick={() => onUnitChange(code)}
              >
                {t(`listing.unit.${code}`)}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
