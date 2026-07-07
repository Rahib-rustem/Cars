'use client';

import { Input, Select } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { CONDITION_LABELS } from '@cars/shared';
import type { ListingFormState } from './listingFormSchema';

const BODY_TYPES = ['Sedan', 'SUV', 'Hatchback', 'Coupe', 'Cabrio', 'Station', 'Minivan', 'Pickup', 'Van'];
const CURRENT_YEAR = new Date().getFullYear();

interface Props {
  form:    ListingFormState;
  errors:  string[];
  onChange: (patch: Partial<ListingFormState>) => void;
}

export function Step1Vehicle({ form, errors, onChange }: Props) {
  const { t } = useI18n();

  const conditionOptions = Object.entries(CONDITION_LABELS).map(([v, l]) => ({ value: v, label: l }));
  const bodyOptions      = BODY_TYPES.map((b) => ({ value: b, label: b }));

  return (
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
      <Select
        label={t('car.condition')}
        options={conditionOptions}
        value={form.condition}
        onChange={(e) => onChange({ condition: e.target.value as ListingFormState['condition'] })}
        placeholder={t('action.filter')}
        error={errors.includes('condition') ? t('car.condition') : undefined}
      />
      <Select
        label={t('car.body')}
        options={bodyOptions}
        value={form.bodyType}
        onChange={(e) => onChange({ bodyType: e.target.value })}
        placeholder={t('common.all')}
      />
      <Input
        label={t('car.color')}
        placeholder="Qara, Ağ, Gümüşü..."
        value={form.color}
        onChange={(e) => onChange({ color: e.target.value })}
      />
    </div>
  );
}
