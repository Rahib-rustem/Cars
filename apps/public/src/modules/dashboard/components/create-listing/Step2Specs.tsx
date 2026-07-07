'use client';

import { useMemo } from 'react';
import { Input, Textarea, CitySelect } from '@/design-system';
import { IconSelect } from '@cars/ui/icon-select';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { getListingSuggestions } from '@cars/shared/listing-suggestions';
import { LISTING_BADGE_LABEL_KEYS, type ListingBadgeKey } from '@cars/shared/listing-badges';
import type { TranslationKey } from '@cars/shared/i18n';
import { ListingBadgePicker } from '@cars/ui/listing-badges';
import type { ListingFormState } from './listingFormSchema';
import { AiSuggestionsPanel } from './AiSuggestionsPanel';
import { getFuelOptions, getTransmissionOptions } from './listingFormIcons';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

function badgeLabel(key: ListingBadgeKey, t: (key: TranslationKey) => string): string {
  return t(LISTING_BADGE_LABEL_KEYS[key] as TranslationKey);
}

export function Step2Specs({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const loadCities = useLoadCities();
  const suggestions = useMemo(
    () =>
      getListingSuggestions({
        make: form.make,
        model: form.model,
        year: form.year,
        condition: form.condition,
      }),
    [form.make, form.model, form.year, form.condition],
  );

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
        <IconSelect
          label={t('car.fuel')}
          options={getFuelOptions()}
          value={form.fuelType}
          onChange={(fuelType) => onChange({ fuelType: fuelType as ListingFormState['fuelType'] })}
          placeholder={t('action.filter')}
          error={errors.includes('fuelType') ? t('car.fuel') : undefined}
        />
        <IconSelect
          label={t('car.transmission')}
          options={getTransmissionOptions()}
          value={form.transmission}
          onChange={(transmission) => onChange({ transmission: transmission as ListingFormState['transmission'] })}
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
        placeholder={t('car.description.placeholder')}
        rows={4}
        value={form.description}
        onChange={(e) => onChange({ description: e.target.value })}
      />

      <AiSuggestionsPanel
        suggestions={suggestions}
        onApply={(patch) => {
          const updates: Partial<ListingFormState> = {};
          if (patch.priceMin != null && patch.priceMax != null) {
            updates.price = String(Math.round((patch.priceMin + patch.priceMax) / 2));
          }
          if (patch.fuelType) updates.fuelType = patch.fuelType;
          if (patch.transmission) updates.transmission = patch.transmission;
          if (patch.description) updates.description = patch.description;
          onChange(updates);
        }}
      />

      <ListingBadgePicker
        title={t('car.listingBadges')}
        value={{
          isOfficial: form.isOfficial,
          hasShowroom: form.hasShowroom,
          vinVerified: form.vinVerified,
          availableByOrder: form.availableByOrder,
          barterPossible: form.barterPossible,
          creditAvailable: form.creditAvailable,
          creditRate: form.creditRate ? Number(form.creditRate) : null,
        }}
        onChange={(patch) => {
          const { creditRate, ...rest } = patch;
          onChange({
            ...rest,
            ...(creditRate !== undefined
              ? { creditRate: creditRate != null ? String(creditRate) : '' }
              : {}),
          });
        }}
        getLabel={(key) => badgeLabel(key, t)}
        creditRateLabel={t('car.creditRate.label')}
      />
    </div>
  );
}
