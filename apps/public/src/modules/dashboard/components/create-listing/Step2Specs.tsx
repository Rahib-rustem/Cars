'use client';

import { Input, Select, Textarea, CitySelect } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { FUEL_TYPE_LABELS, TRANSMISSION_LABELS } from '@cars/shared';
import type { ListingFormState } from './listingFormSchema';

interface Props {
  form:    ListingFormState;
  errors:  string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

export function Step2Specs({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const loadCities = useLoadCities();

  const fuelOptions         = Object.entries(FUEL_TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }));
  const transmissionOptions = Object.entries(TRANSMISSION_LABELS).map(([v, l]) => ({ value: v, label: l }));

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label={`${t('car.price')} (AZN)`}
          type="number"
          placeholder="25000"
          min={0}
          value={form.price}
          onChange={(e) => onChange({ price: e.target.value })}
          error={errors.includes('price') ? t('car.price') : undefined}
          required
        />
        <Input
          label={`${t('car.mileage')} (km)`}
          type="number"
          placeholder="80000"
          min={0}
          value={form.mileage}
          onChange={(e) => onChange({ mileage: e.target.value })}
          error={errors.includes('mileage') ? t('car.mileage') : undefined}
          required
        />
        <Select
          label={t('car.fuel')}
          options={fuelOptions}
          value={form.fuelType}
          onChange={(e) => onChange({ fuelType: e.target.value as ListingFormState['fuelType'] })}
          placeholder={t('action.filter')}
          error={errors.includes('fuelType') ? t('car.fuel') : undefined}
        />
        <Select
          label={t('car.transmission')}
          options={transmissionOptions}
          value={form.transmission}
          onChange={(e) => onChange({ transmission: e.target.value as ListingFormState['transmission'] })}
          placeholder={t('action.filter')}
          error={errors.includes('transmission') ? t('car.transmission') : undefined}
        />
        <Input
          label={`${t('car.engine')} (L)`}
          type="number"
          placeholder="2.0"
          step="0.1"
          min={0}
          value={form.engineSize}
          onChange={(e) => onChange({ engineSize: e.target.value })}
        />
        <Input
          label={t('car.hp')}
          type="number"
          placeholder="150"
          min={0}
          value={form.horsepower}
          onChange={(e) => onChange({ horsepower: e.target.value })}
        />
        <Input
          label={t('car.doors')}
          type="number"
          placeholder="4"
          min={2}
          max={6}
          value={form.doors}
          onChange={(e) => onChange({ doors: e.target.value })}
        />
        <Input
          label={t('car.seats')}
          type="number"
          placeholder="5"
          min={1}
          max={9}
          value={form.seats}
          onChange={(e) => onChange({ seats: e.target.value })}
        />
        <Input
          label={t('car.vin')}
          placeholder="1HGBH41JXMN109186"
          value={form.vin}
          onChange={(e) => onChange({ vin: e.target.value })}
          className="sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <CitySelect
            label={t('car.location')}
            value={form.location}
            onChange={(location) => onChange({ location })}
            loadCities={loadCities}
            placeholder={t('admin.dealers.selectCity')}
            searchPlaceholder={t('action.search')}
            emptyMessage={t('admin.cars.citiesLoadError')}
            error={errors.includes('location') ? t('car.location') : undefined}
          />
        </div>
      </div>

      <Textarea
        label={t('car.description')}
        placeholder="Avtomobil haqqında ətraflı məlumat..."
        rows={4}
        value={form.description}
        onChange={(e) => onChange({ description: e.target.value })}
      />

      {/* Listing badges */}
      <div>
        <p className="mb-3 text-sm font-medium text-gray-700">Elan nişanları</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            ['isOfficial',       t('badge.official')],
            ['hasShowroom',      t('badge.showroom')],
            ['vinVerified',      t('badge.vin')],
            ['availableByOrder', t('badge.order')],
            ['barterPossible',   t('badge.barter')],
            ['creditAvailable',  t('badge.credit')],
          ] as [keyof ListingFormState, string][]).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 p-3 hover:bg-gray-50">
              <input
                type="checkbox"
                checked={form[key] as boolean}
                onChange={(e) => onChange({ [key]: e.target.checked })}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700">{label}</span>
            </label>
          ))}
        </div>
        {form.creditAvailable && (
          <div className="mt-3">
            <Input
              label={`${t('car.credit.rate')} (%)`}
              type="number"
              placeholder="12"
              min={0}
              max={100}
              value={form.creditRate}
              onChange={(e) => onChange({ creditRate: e.target.value })}
            />
          </div>
        )}
      </div>
    </div>
  );
}
