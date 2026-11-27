'use client';

import { useMemo } from 'react';
import type { FuelType, Transmission } from '@cars/types';
import { Input, Select } from '@cars/ui';
import { useListingFormI18n } from '../env/ListingFormEnv';
import { getFuelOptions, getTransmissionOptions } from './listingFormIcons';
import { ChipPicker } from './ChipPicker';
import type { ListingFormState } from './listingFormSchema';

type SpecPatch = Partial<Pick<ListingFormState, 'fuelType' | 'engineSize' | 'horsepower' | 'transmission' | 'batteryCapacity'>>;

const BATTERY_FUEL_TYPES = new Set(['ELECTRIC', 'PLUG_IN_HYBRID']);

interface Props {
  fuelType: ListingFormState['fuelType'];
  engineSize: string;
  horsepower: string;
  batteryCapacity: string;
  transmission: ListingFormState['transmission'];
  onChange: (patch: SpecPatch) => void;
  fuelError?: string;
  transmissionError?: string;
  engineError?: string;
  horsepowerError?: string;
  /** Global engine-volume option list (cc), meta.engineVolumes. When present, offered
   * as a dropdown instead of a free-text input — matches the external reference
   * marketplace's own no-data form, which never lets engine volume be typed in by
   * hand (only horsepower is free text there). */
  engineVolumes?: number[];
}

function ccToLiters(cc: number): string {
  const liters = cc / 1000;
  return Number.isInteger(liters) ? String(liters) : liters.toFixed(1);
}

/** engineSize is stored in the form as litres ("1.6"); engineVolumes/option
 * keys are in cc ("1600") — comparing the two directly (as a previous version
 * of this file did after a refactor dropped the conversion) means a picked
 * option never matches `value`, so nothing ever shows as selected even though
 * the click did update the form. Round-tripping through cc here is what keeps
 * the two comparable. */
function litersToCc(liters: string): number | null {
  const n = parseFloat(liters);
  if (Number.isNaN(n) || n <= 0) return null;
  return Math.round(n * 1000);
}

function SpecSection({ label, required, error, children }: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
      </p>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

/**
 * Specs picker for models with no real generation/modification catalog data.
 * Always the full global option lists (fuel types, engine volumes, transmissions)
 * with nothing pre-narrowed or pre-selected — matches the external reference
 * marketplace's own no-data form exactly: it never guesses from a single
 * legacy-spec data point, it just lets the user pick everything by hand.
 * (Previously this had a "smart mode" that derived narrowed, often
 * single-option grids from vehicle-model-specs.json's one-best-guess variant —
 * removed per istifadəçi request to never auto-select, confirmed after a real
 * case (Mercedes AMG One) showed body type/fuel/engine all silently narrowed
 * to one guessed value the user never actually chose.)
 */
export function EngineSpecCascade({
  fuelType,
  engineSize,
  horsepower,
  batteryCapacity,
  transmission,
  onChange,
  fuelError,
  transmissionError,
  engineError,
  horsepowerError,
  engineVolumes,
}: Props) {
  const { t } = useListingFormI18n();

  const fuelOptions = useMemo(
    () => getFuelOptions(t).map((o) => ({ id: o.value, name: o.label })),
    [t],
  );
  const transmissionOptions = useMemo(
    () => getTransmissionOptions(t).map((o) => ({ id: o.value, name: o.label })),
    [t],
  );
  const engineOptions = useMemo(() => {
    if (!engineVolumes?.length) return [];
    return [...new Set(engineVolumes)]
      .sort((a, b) => a - b)
      .map((cc) => ({ value: String(cc), label: `${cc} ${t('listing.unit.cc')}` }));
  }, [engineVolumes, t]);
  const engineCcValue = litersToCc(engineSize);

  return (
    <div className="space-y-4">
      <SpecSection label={t('car.fuel')} required error={fuelError}>
        <ChipPicker
          options={fuelOptions}
          value={fuelType}
          onChange={(opt) => onChange({ fuelType: opt.id as FuelType })}
        />
      </SpecSection>
      {engineOptions.length > 0 ? (
        <SpecSection label={`${t('car.engine')} (${t('listing.unit.cc')})`} required error={engineError}>
          <Select
            placeholder={t('listing.placeholder.selectEngineSize')}
            options={engineOptions}
            value={engineCcValue != null ? String(engineCcValue) : ''}
            onChange={(e) => onChange({ engineSize: e.target.value ? ccToLiters(Number(e.target.value)) : '' })}
          />
        </SpecSection>
      ) : (
        <SpecSection label={`${t('car.engine')} (${t('listing.unit.liters')})`} required error={engineError}>
          <Input
            type="number"
            placeholder={t('listing.placeholder.engineSize')}
            step="0.1"
            min={0}
            value={engineSize}
            onChange={(e) => onChange({ engineSize: e.target.value })}
          />
        </SpecSection>
      )}
      <SpecSection label={t('car.hp')} required error={horsepowerError}>
        <Input
          type="number"
          placeholder={t('listing.placeholder.horsepower')}
          min={0}
          value={horsepower}
          onChange={(e) => onChange({ horsepower: e.target.value })}
        />
      </SpecSection>
      {fuelType && BATTERY_FUEL_TYPES.has(fuelType) && (
        <Input
          label={`${t('car.battery')} (${t('listing.unit.kwh')})`}
          type="number"
          placeholder={t('listing.placeholder.batteryCapacity')}
          step="0.1"
          min={0}
          value={batteryCapacity}
          onChange={(e) => onChange({ batteryCapacity: e.target.value })}
        />
      )}
      <SpecSection label={t('car.transmission')} required error={transmissionError}>
        <ChipPicker
          options={transmissionOptions}
          value={transmission}
          onChange={(opt) => onChange({ transmission: opt.id as Transmission })}
        />
      </SpecSection>
    </div>
  );
}
