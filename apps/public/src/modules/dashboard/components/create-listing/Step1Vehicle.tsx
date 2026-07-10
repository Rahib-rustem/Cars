'use client';

import { useEffect, useMemo, useState } from 'react';
import type { VehicleMeta } from '@cars/types';
import { IconSelect } from '@cars/ui/icon-select';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getListingSuggestions } from '@cars/shared/listing-suggestions';
import type { ListingFormState } from './listingFormSchema';
import { AiSuggestionsPanel } from './AiSuggestionsPanel';
import { getConditionOptions } from './listingFormIcons';
import { MakePicker } from './MakePicker';
import { ModelPickerPanel } from './ModelPickerPanel';
import { BodyTypeMenu } from './BodyTypeMenu';
import { ColorMenu } from './ColorMenu';
import { ModelYearMenu } from './ModelYearMenu';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

export function Step1Vehicle({ form, errors, onChange }: Props) {
  const { t } = useI18n();
  const [meta, setMeta] = useState<VehicleMeta | null>(null);

  useEffect(() => {
    vehicleCatalogApi.meta().then((res) => setMeta(res.data)).catch(() => setMeta(null));
  }, []);

  const suggestions = useMemo(
    () => getListingSuggestions({ make: form.make, model: form.model, year: form.year, condition: form.condition }),
    [form.make, form.model, form.year, form.condition],
  );

  const yearOptions = meta?.years ?? [];

  return (
    <div className="space-y-6">
      <MakePicker
        value={form.make}
        makeId={form.makeId}
        onSelect={(make) =>
          onChange({
            make: make.name,
            makeId: make.id,
            model: '',
            modelId: '',
            bodyType: '',
            year: '',
            fuelType: '',
            engineSize: '',
            horsepower: '',
            transmission: '',
          })
        }
        error={errors.includes('make') ? t('auth.error.required.first') : undefined}
      />

      <ModelPickerPanel
        makeId={form.makeId}
        makeName={form.make}
        value={form.model}
        modelId={form.modelId}
        onSelect={(model) =>
          onChange({
            model: model.name,
            modelId: model.id,
            bodyType: '',
            year: '',
            fuelType: '',
            engineSize: '',
            horsepower: '',
            transmission: '',
          })
        }
        error={errors.includes('model') ? t('auth.error.required.last') : undefined}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <ModelYearMenu
          makeId={form.makeId}
          modelId={form.modelId}
          modelName={form.model}
          value={form.year}
          condition={form.condition}
          fallbackYears={yearOptions}
          onChange={(patch) => onChange(patch)}
          error={errors.includes('year') ? t('car.year') : undefined}
        />

        <IconSelect
          label={t('car.condition')}
          options={getConditionOptions()}
          value={form.condition}
          onChange={(condition) => onChange({ condition: condition as ListingFormState['condition'] })}
          placeholder={t('action.filter')}
          error={errors.includes('condition') ? t('car.condition') : undefined}
        />
      </div>

      <BodyTypeMenu
        makeId={form.makeId}
        modelId={form.modelId}
        modelName={form.model}
        value={form.bodyType}
        onChange={(bodyType) => onChange({ bodyType })}
      />

      {meta && (
        <ColorMenu
          colors={meta.colors}
          value={form.color}
          onChange={(color) => onChange({ color })}
          error={errors.includes('color') ? t('car.color') : undefined}
        />
      )}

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
