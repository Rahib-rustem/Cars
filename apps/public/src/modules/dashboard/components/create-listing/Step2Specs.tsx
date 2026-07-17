'use client';

import { useMemo, useEffect } from 'react';
import { Input, CitySelect } from '@/design-system';
import { RichTextEditor } from '@cars/ui/rich-text-editor';
import type { VehicleMeta } from '@cars/types';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { getListingSuggestions } from '@cars/shared/listing-suggestions';
import { LISTING_BADGE_LABEL_KEYS, type ListingBadgeKey } from '@cars/shared/listing-badges';
import type { TranslationKey } from '@cars/shared/i18n';
import { ListingBadgePicker } from '@cars/ui/listing-badges';
import { getRichTextEditorLabels } from '@/shared/utils/richTextEditorLabels';
import type { ListingFormState } from './listingFormSchema';
import { AiSuggestionsPanel } from './AiSuggestionsPanel';
import { CascadeSpecFields } from './CascadeSpecFields';
import { EngineSpecCascade } from './EngineSpecCascade';
import { useSalonActive } from '@/modules/dashboard/hooks/useSalonActive';
import { useVehicleCascadeProfile } from './useVehicleCascadeProfile';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
  meta?: VehicleMeta | null;
  /** Hide AI price/spec suggestions (edit page keeps saved values). */
  hideSuggestions?: boolean;
}

function badgeLabel(key: ListingBadgeKey, t: (key: TranslationKey) => string): string {
  return t(LISTING_BADGE_LABEL_KEYS[key] as TranslationKey);
}

export function Step2Specs({ form, errors, onChange, meta = null, hideSuggestions = false }: Props) {
  const { t } = useI18n();
  const salonActive = useSalonActive();
  const loadCities = useLoadCities();
  const { profile, loading: profileLoading } = useVehicleCascadeProfile(form);
  const hasCascade = Boolean(profile?.generations && profile.generations.length > 0);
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

  useEffect(() => {
    if (!salonActive && form.availableByOrder) {
      onChange({ availableByOrder: false });
    }
  }, [salonActive, form.availableByOrder, onChange]);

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

        {profileLoading && form.makeId ? (
          <p className="sm:col-span-2 text-sm text-gray-400">{t('common.loading')}</p>
        ) : hasCascade && profile ? (
          <CascadeSpecFields
            form={form}
            profile={profile}
            meta={meta}
            errors={errors}
            onChange={onChange}
          />
        ) : (
          <>
            <EngineSpecCascade
              makeId={form.makeId}
              modelId={form.modelId}
              modelName={form.model}
              year={form.year}
              generationId={form.generationId}
              bodyTypeId={form.bodyTypeId}
              bodyType={form.bodyType}
              fuelType={form.fuelType}
              engineSize={form.engineSize}
              horsepower={form.horsepower}
              transmission={form.transmission}
              onChange={onChange}
              fuelError={errors.includes('fuelType') ? t('car.fuel') : undefined}
              transmissionError={errors.includes('transmission') ? t('car.transmission') : undefined}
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
          </>
        )}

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

      <RichTextEditor
        label={t('car.description')}
        placeholder={t('car.description.placeholder')}
        value={form.description}
        onChange={(description) => onChange({ description })}
        labels={getRichTextEditorLabels(t)}
        minHeight={120}
      />

      {!hideSuggestions && (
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
      )}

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
        hiddenKeys={salonActive ? [] : ['availableByOrder']}
      />
    </div>
  );
}
