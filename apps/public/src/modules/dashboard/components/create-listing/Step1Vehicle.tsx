'use client';

import { useMemo } from 'react';
import { Input } from '@/design-system';
import { ColorPicker } from '@cars/ui/color-picker';
import { IconSelect } from '@cars/ui/icon-select';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getListingSuggestions } from '@cars/shared/listing-suggestions';
import { CAR_COLOR_OPTIONS } from '@cars/shared/listing-colors';
import type { TranslationKey } from '@cars/shared/i18n';
import type { ListingFormState } from './listingFormSchema';
import { AiSuggestionsPanel } from './AiSuggestionsPanel';
import { getBodyTypeOptions, getConditionOptions } from './listingFormIcons';

const CURRENT_YEAR = new Date().getFullYear();

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

export function Step1Vehicle({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const colorOptions = useMemo(
    () =>
      CAR_COLOR_OPTIONS.map((c) => ({
        id: c.id,
        hex: c.hex,
        label: t(c.labelKey as TranslationKey),
      })),
    [t],
  );
  const suggestions = useMemo(
    () => getListingSuggestions({ make: form.make, model: form.model, year: form.year, condition: form.condition }),
    [form.make, form.model, form.year, form.condition],
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          label={t('car.make')}
          placeholder="BMW, Toyota..."
          value={form.make}
          onChange={(e) => onChange({ make: e.target.value })}
          error={errors.includes('make') ? t('auth.error.required.first') : undefined}
          required
        />
        <Input
          label={t('car.model')}
          placeholder="X5, Camry..."
          value={form.model}
          onChange={(e) => onChange({ model: e.target.value })}
          error={errors.includes('model') ? t('auth.error.required.last') : undefined}
          required
        />
        <Input
          label={t('car.year')}
          type="number"
          placeholder={String(CURRENT_YEAR)}
          min={1900}
          max={CURRENT_YEAR + 1}
          value={form.year}
          onChange={(e) => onChange({ year: e.target.value })}
          error={errors.includes('year') ? t('car.year') : undefined}
          required
        />
        <IconSelect
          label={t('car.condition')}
          options={getConditionOptions()}
          value={form.condition}
          onChange={(condition) => onChange({ condition: condition as ListingFormState['condition'] })}
          placeholder={t('action.filter')}
          error={errors.includes('condition') ? t('car.condition') : undefined}
        />
        <IconSelect
          label={t('car.body')}
          options={getBodyTypeOptions()}
          value={form.bodyType}
          onChange={(bodyType) => onChange({ bodyType })}
          placeholder={t('common.all')}
        />
        <div className="sm:col-span-2">
          <ColorPicker
            label={t('car.color')}
            options={colorOptions}
            value={form.color}
            onChange={(color) => onChange({ color })}
            placeholder={t('car.color.placeholder')}
            error={errors.includes('color') ? t('car.color') : undefined}
          />
        </div>
      </div>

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
    </div>
  );
}
