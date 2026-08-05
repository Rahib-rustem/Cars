'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FuelType, Transmission, VehicleVariant } from '@cars/types';
import { Button, cn, Input, SpecFieldsSkeleton } from '@/design-system';
import { CheckIcon } from '@cars/ui/icons';
import { fuelTypeKey, transmissionTypeKey } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';
import { getFuelOptions, getTransmissionOptions } from './listingFormIcons';
import { ChipPicker } from './ChipPicker';
import type { ListingFormState } from './listingFormSchema';

type SpecPatch = Partial<Pick<ListingFormState, 'fuelType' | 'engineSize' | 'horsepower' | 'transmission'>>;

/** Matches useAutoSelectSingleOption's delay — same "sees it, then it selects" feel. */
const AUTO_SELECT_DELAY_MS = 480;

interface Props {
  makeId: string;
  modelId: string;
  modelName?: string;
  year?: string;
  generationId?: string;
  bodyTypeId?: string;
  bodyType?: string;
  fuelType: ListingFormState['fuelType'];
  engineSize: string;
  horsepower: string;
  transmission: ListingFormState['transmission'];
  onChange: (patch: SpecPatch) => void;
  fuelError?: string;
  transmissionError?: string;
}

function ccToLiters(cc: number): string {
  const liters = cc / 1000;
  return Number.isInteger(liters) ? String(liters) : liters.toFixed(1);
}

function parseLitersToCc(liters: string): number | null {
  const n = parseFloat(liters);
  if (Number.isNaN(n) || n <= 0) return null;
  return Math.round(n * 1000);
}

interface MenuOption {
  key: string;
  label: string;
  sublabel?: string;
}

function engineVolumesMatch(selectedCc: number | null, variantCc: number | null): boolean {
  if (selectedCc == null || variantCc == null) return true;
  if (selectedCc === variantCc) return true;
  return ccToLiters(selectedCc) === ccToLiters(variantCc);
}

function matchesVariant(
  v: VehicleVariant,
  fuel: string,
  engineCc: number | null,
  power: number | null,
) {
  if (fuel && v.fuelType !== fuel) return false;
  if (engineCc != null && v.engineVolume != null && !engineVolumesMatch(engineCc, v.engineVolume)) return false;
  if (power != null && v.power !== power) return false;
  return true;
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

function SpecOptionGrid({
  options,
  value,
  onSelect,
  columns = 2,
}: {
  options: MenuOption[];
  value: string;
  onSelect: (key: string) => void;
  columns?: 2 | 3;
}) {
  if (options.length === 0) {
    return <p className="text-sm text-gray-500">—</p>;
  }

  return (
    <div className={cn('grid gap-3', columns === 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2')}>
      {options.map((opt) => {
        const selected = value === opt.key;
        return (
          <Button
            key={opt.key}
            type="button"
            variant="ghost"
            onClick={() => onSelect(opt.key)}
            className={cn(
              'flex h-auto min-h-[72px] flex-col items-center justify-center gap-1 rounded-xl border-2 bg-white px-3 py-3 text-center font-normal shadow-none',
              selected
                ? 'border-primary-500 bg-primary-50 hover:bg-primary-50'
                : 'border-gray-100 hover:border-primary-200 hover:bg-primary-50/40',
            )}
          >
            <span className="flex items-center gap-1.5">
              {selected && (
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-500 text-white">
                  <CheckIcon className="h-2.5 w-2.5" />
                </span>
              )}
              <span className={cn('text-sm font-semibold leading-tight', selected ? 'text-primary-800' : 'text-gray-900')}>
                {opt.label}
              </span>
            </span>
            {opt.sublabel && (
              <span className={cn('text-xs', selected ? 'text-primary-700/80' : 'text-gray-500')}>{opt.sublabel}</span>
            )}
          </Button>
        );
      })}
    </div>
  );
}

export function EngineSpecCascade({
  makeId,
  modelId,
  modelName,
  year,
  generationId,
  bodyTypeId,
  bodyType,
  fuelType,
  engineSize,
  horsepower,
  transmission,
  onChange,
  fuelError,
  transmissionError,
}: Props) {
  const { t } = useI18n();
  const [variants, setVariants] = useState<VehicleVariant[]>([]);
  const [loading, setLoading] = useState(false);

  const disabled = !makeId || !modelId;

  const loadVariants = useCallback(async () => {
    if (!makeId || !modelId) {
      setVariants([]);
      return;
    }
    setLoading(true);
    try {
      const yearNum = year ? Number(year) : NaN;
      const res = await vehicleCatalogApi.modelProfile(makeId, modelId, {
        modelName,
        year: Number.isFinite(yearNum) ? yearNum : undefined,
        generationId: generationId || undefined,
        categoryId: bodyTypeId || undefined,
        categoryName: bodyTypeId ? undefined : bodyType || undefined,
      });
      setVariants(res.data.variants.filter((v) => v.fuelType));
    } catch {
      setVariants([]);
    } finally {
      setLoading(false);
    }
  }, [makeId, modelId, modelName, year, generationId, bodyTypeId, bodyType]);

  useEffect(() => {
    void loadVariants();
  }, [loadVariants]);

  const smartMode = variants.length > 0;
  const selectedEngineCc = parseLitersToCc(engineSize);
  const engineValue = selectedEngineCc != null ? String(selectedEngineCc) : '';
  const selectedPower = horsepower ? Number(horsepower) : null;

  const fuelOptions = useMemo(() => {
    const seen = new Map<string, MenuOption>();
    for (const v of variants) {
      if (!v.fuelType || seen.has(v.fuelType)) continue;
      seen.set(v.fuelType, {
        key: v.fuelType,
        label: t(fuelTypeKey(v.fuelType as FuelType)),
      });
    }
    return [...seen.values()];
  }, [variants, t]);

  const engineOptions = useMemo(() => {
    if (!fuelType) return [];
    const seen = new Map<string, MenuOption>();
    for (const v of variants) {
      if (!matchesVariant(v, fuelType, null, null) || v.engineVolume == null) continue;
      const label = `${ccToLiters(v.engineVolume)} ${t('listing.unit.liters')}`;
      if (seen.has(label)) continue;
      seen.set(label, {
        key: String(v.engineVolume),
        label,
        sublabel: v.batteryCapacity ? `${v.batteryCapacity} kWh` : undefined,
      });
    }
    return [...seen.values()].sort((a, b) => Number(a.key) - Number(b.key));
  }, [variants, fuelType, t]);

  const hpOptions = useMemo(() => {
    if (!fuelType) return [];
    const seen = new Map<string, MenuOption>();
    for (const v of variants) {
      if (!matchesVariant(v, fuelType, engineOptions.length > 0 ? selectedEngineCc : null, null)) continue;
      const key = String(v.power);
      if (seen.has(key)) continue;
      seen.set(key, { key, label: `${v.power} ${t('car.hp.unit')}` });
    }
    return [...seen.values()].sort((a, b) => Number(a.key) - Number(b.key));
  }, [variants, fuelType, engineOptions.length, selectedEngineCc, t]);

  const transmissionOptions = useMemo(() => {
    if (!fuelType) return [];
    const seen = new Map<string, MenuOption>();
    for (const v of variants) {
      if (!v.transmission) continue;
      if (!matchesVariant(
        v,
        fuelType,
        engineOptions.length > 0 ? selectedEngineCc : null,
        hpOptions.length > 0 ? selectedPower : null,
      )) continue;
      if (seen.has(v.transmission)) continue;
      seen.set(v.transmission, {
        key: v.transmission,
        label: t(transmissionTypeKey(v.transmission as Transmission)),
      });
    }
    return [...seen.values()];
  }, [variants, fuelType, engineOptions.length, hpOptions.length, selectedEngineCc, selectedPower, t]);

  const needsEngine = engineOptions.length > 0;
  const needsHp = hpOptions.length > 0;
  const needsTransmission = transmissionOptions.length > 0;

  // Auto-fill the next unlocked field when it has exactly one option — mirrors
  // useAutoSelectSingleOption, which only covers the generation/cascade catalog path.
  // Models without generation data (variants-only, e.g. no "nəsil" entry) render this
  // component instead, and previously required a manual click even with a single choice.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!smartMode) return;

    const timer = window.setTimeout(() => {
      if (!fuelType) {
        if (fuelOptions.length === 1) {
          onChangeRef.current({
            fuelType: fuelOptions[0].key as FuelType,
            engineSize: '',
            horsepower: '',
            transmission: '',
          });
        }
        return;
      }
      if (needsEngine && !engineValue) {
        if (engineOptions.length === 1) {
          onChangeRef.current({
            engineSize: ccToLiters(Number(engineOptions[0].key)),
            horsepower: '',
            transmission: '',
          });
        }
        return;
      }
      if (needsHp && !horsepower) {
        if (hpOptions.length === 1) {
          onChangeRef.current({ horsepower: hpOptions[0].key, transmission: '' });
        }
        return;
      }
      if (needsTransmission && !transmission) {
        if (transmissionOptions.length === 1) {
          onChangeRef.current({ transmission: transmissionOptions[0].key as Transmission });
        }
      }
    }, AUTO_SELECT_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [
    smartMode,
    fuelType,
    fuelOptions,
    needsEngine,
    engineValue,
    engineOptions,
    needsHp,
    horsepower,
    hpOptions,
    needsTransmission,
    transmission,
    transmissionOptions,
  ]);

  const legacyFuelOptions = useMemo(
    () => getFuelOptions(t).map((o) => ({ id: o.value, name: o.label })),
    [t],
  );
  const legacyTransmissionOptions = useMemo(
    () => getTransmissionOptions(t).map((o) => ({ id: o.value, name: o.label })),
    [t],
  );

  if (loading) {
    return <SpecFieldsSkeleton />;
  }

  if (!smartMode) {
    return (
      <div className="space-y-4">
        <SpecSection label={t('car.fuel')} required error={fuelError}>
          <ChipPicker
            options={legacyFuelOptions}
            value={fuelType}
            onChange={(opt) => onChange({ fuelType: opt.id as FuelType })}
          />
        </SpecSection>
        <Input
          label={`${t('car.engine')} (${t('listing.unit.liters')})`}
          type="number"
          placeholder={t('listing.placeholder.engineSize')}
          step="0.1"
          min={0}
          value={engineSize}
          onChange={(e) => onChange({ engineSize: e.target.value })}
        />
        <Input
          label={t('car.hp')}
          type="number"
          placeholder={t('listing.placeholder.horsepower')}
          min={0}
          value={horsepower}
          onChange={(e) => onChange({ horsepower: e.target.value })}
        />
        <SpecSection label={t('car.transmission')} required error={transmissionError}>
          <ChipPicker
            options={legacyTransmissionOptions}
            value={transmission}
            onChange={(opt) => onChange({ transmission: opt.id as Transmission })}
          />
        </SpecSection>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SpecSection label={t('car.fuel')} required error={fuelError}>
        <ChipPicker
          options={fuelOptions.map((o) => ({ id: o.key, name: o.label }))}
          value={fuelType}
          onChange={(opt) => onChange({
            fuelType: opt.id as FuelType,
            engineSize: '',
            horsepower: '',
            transmission: '',
          })}
        />
      </SpecSection>

      {needsEngine && (
        <SpecSection label={`${t('car.engine')} (${t('listing.unit.liters')})`}>
          <SpecOptionGrid
            options={engineOptions}
            value={engineValue}
            onSelect={(key) => onChange({
              engineSize: ccToLiters(Number(key)),
              horsepower: '',
              transmission: '',
            })}
          />
        </SpecSection>
      )}

      {needsHp && (
        <SpecSection label={t('car.hp')}>
          <SpecOptionGrid
            options={hpOptions}
            value={horsepower}
            onSelect={(key) => onChange({ horsepower: key, transmission: '' })}
            columns={3}
          />
        </SpecSection>
      )}

      {needsTransmission && (
        <SpecSection label={t('car.transmission')} required error={transmissionError}>
          <ChipPicker
            options={transmissionOptions.map((o) => ({ id: o.key, name: o.label }))}
            value={transmission}
            onChange={(opt) => onChange({ transmission: opt.id as Transmission })}
          />
        </SpecSection>
      )}

      {disabled && (
        <p className="text-sm text-gray-400">{t('listing.spec.selectModelFirst')}</p>
      )}
    </div>
  );
}
