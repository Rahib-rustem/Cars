'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FuelType, Transmission, VehicleVariant } from '@cars/types';
import { cn, Input } from '@/design-system';
import { IconSelect } from '@cars/ui/icon-select';
import { ChevronDownIcon, CheckIcon, FuelIcon, GearIcon } from '@cars/ui/icons';
import { FUEL_TYPE_LABELS, TRANSMISSION_LABELS } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';
import { getFuelOptions, getTransmissionOptions } from './listingFormIcons';
import type { ListingFormState } from './listingFormSchema';

type SpecPatch = Partial<Pick<ListingFormState, 'fuelType' | 'engineSize' | 'horsepower' | 'transmission'>>;

interface Props {
  makeId: string;
  modelId: string;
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
  fuelType: string,
  engineCc: number | null,
  power: number | null,
) {
  if (fuelType && v.fuelType !== fuelType) return false;
  if (engineCc != null && v.engineVolume != null && !engineVolumesMatch(engineCc, v.engineVolume)) return false;
  if (power != null && v.power !== power) return false;
  return true;
}

function SpecDropdownMenu({
  label,
  required,
  value,
  placeholder,
  disabled,
  loading,
  options,
  onSelect,
  error,
  icon = 'fuel',
}: {
  label: string;
  required?: boolean;
  value: string;
  placeholder: string;
  disabled?: boolean;
  loading?: boolean;
  options: MenuOption[];
  onSelect: (key: string) => void;
  error?: string;
  icon?: 'fuel' | 'gear';
}) {
  const { t } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const Icon = icon === 'gear' ? GearIcon : FuelIcon;

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const selected = options.find((o) => o.key === value);

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      <label className="text-sm font-medium text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-xl border bg-white px-4 text-left text-sm',
          disabled && 'cursor-not-allowed bg-gray-50 text-gray-400',
          error ? 'border-red-400' : 'border-gray-200',
        )}
      >
        <span className={cn('truncate', selected ? 'text-gray-900' : 'text-gray-400')}>
          {selected?.label || placeholder}
        </span>
        <ChevronDownIcon size={16} className={cn('shrink-0 text-gray-400', open && 'rotate-180')} />
      </button>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-56 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-xl">
          {loading ? (
            <p className="py-6 text-center text-sm text-gray-400">{t('common.loading')}</p>
          ) : options.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">{t('common.noResults')}</p>
          ) : (
            options.map((opt) => {
              const active = value === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    onSelect(opt.key);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                    active ? 'bg-primary-50 text-primary-800' : 'hover:bg-gray-50',
                  )}
                >
                  <Icon size={16} className={active ? 'text-primary-600' : 'text-gray-400'} />
                  <span className="flex-1">
                    <span className="block">{opt.label}</span>
                    {opt.sublabel && <span className="block text-xs text-gray-400">{opt.sublabel}</span>}
                  </span>
                  {active && <CheckIcon size={14} className="text-primary-600" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export function EngineSpecCascade({
  makeId,
  modelId,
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
      const res = await vehicleCatalogApi.modelProfile(makeId, modelId);
      setVariants(res.data.variants.filter((v) => v.fuelType));
    } catch {
      setVariants([]);
    } finally {
      setLoading(false);
    }
  }, [makeId, modelId]);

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
        label: FUEL_TYPE_LABELS[v.fuelType as FuelType] ?? v.fuelType,
      });
    }
    return [...seen.values()];
  }, [variants]);

  const engineOptions = useMemo(() => {
    if (!fuelType) return [];
    const seen = new Map<string, MenuOption>();
    for (const v of variants) {
      if (!matchesVariant(v, fuelType, null, null) || v.engineVolume == null) continue;
      const label = `${ccToLiters(v.engineVolume)} L`;
      if (seen.has(label)) continue;
      seen.set(label, {
        key: String(v.engineVolume),
        label,
        sublabel: v.batteryCapacity ? `${v.batteryCapacity} kWh` : undefined,
      });
    }
    return [...seen.values()].sort((a, b) => Number(a.key) - Number(b.key));
  }, [variants, fuelType]);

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
        label: TRANSMISSION_LABELS[v.transmission as Transmission] ?? v.transmission,
      });
    }
    return [...seen.values()];
  }, [variants, fuelType, engineOptions.length, hpOptions.length, selectedEngineCc, selectedPower]);

  const needsEngine = engineOptions.length > 0;
  const needsHp = hpOptions.length > 0;
  const needsTransmission = transmissionOptions.length > 0;

  if (!smartMode) {
    return (
      <>
        <IconSelect
          label={t('car.fuel')}
          options={getFuelOptions()}
          value={fuelType}
          onChange={(next) => onChange({ fuelType: next as FuelType })}
          placeholder={disabled ? t('listing.spec.selectModelFirst') : t('action.filter')}
          error={fuelError}
        />
        <Input
          label={`${t('car.engine')} (L)`}
          type="number"
          placeholder="2.0"
          step="0.1"
          min={0}
          value={engineSize}
          onChange={(e) => onChange({ engineSize: e.target.value })}
        />
        <Input
          label={t('car.hp')}
          type="number"
          placeholder="150"
          min={0}
          value={horsepower}
          onChange={(e) => onChange({ horsepower: e.target.value })}
        />
        <IconSelect
          label={t('car.transmission')}
          options={getTransmissionOptions()}
          value={transmission}
          onChange={(next) => onChange({ transmission: next as Transmission })}
          placeholder={t('action.filter')}
          error={transmissionError}
        />
      </>
    );
  }

  return (
    <>
      <SpecDropdownMenu
        label={t('car.fuel')}
        required
        value={fuelType}
        placeholder={disabled ? t('listing.spec.selectModelFirst') : t('listing.spec.selectFuel')}
        disabled={disabled || loading}
        loading={loading}
        options={fuelOptions}
        onSelect={(key) => onChange({
          fuelType: key as FuelType,
          engineSize: '',
          horsepower: '',
          transmission: '',
        })}
        error={fuelError}
      />

      <SpecDropdownMenu
        label={`${t('car.engine')} (L)`}
        value={engineValue}
        placeholder={
          !fuelType
            ? t('listing.spec.selectFuelFirst')
            : !needsEngine
              ? t('listing.spec.noEngineData')
              : t('listing.spec.selectEngine')
        }
        disabled={!fuelType || !needsEngine}
        options={engineOptions}
        onSelect={(key) => onChange({
          engineSize: ccToLiters(Number(key)),
          horsepower: '',
          transmission: '',
        })}
      />

      <SpecDropdownMenu
        label={t('car.hp')}
        value={horsepower}
        placeholder={
          needsEngine && !engineValue
            ? t('listing.spec.selectEngineFirst')
            : t('listing.spec.selectHp')
        }
        disabled={!fuelType || (needsEngine && !engineValue) || !needsHp}
        options={hpOptions}
        onSelect={(key) => onChange({ horsepower: key, transmission: '' })}
      />

      <SpecDropdownMenu
        label={t('car.transmission')}
        required
        value={transmission}
        placeholder={
          needsHp && !horsepower
            ? t('listing.spec.selectHpFirst')
            : t('listing.spec.selectTransmission')
        }
        disabled={
          !fuelType
          || (needsEngine && !engineValue)
          || (needsHp && !horsepower)
          || !needsTransmission
        }
        options={transmissionOptions}
        onSelect={(key) => onChange({ transmission: key as Transmission })}
        error={transmissionError}
        icon="gear"
      />
    </>
  );
}
