'use client';

import { RadioGroup, RadioGroupItem } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

interface Props {
  availableByOrder: boolean;
  value: boolean | null;
  error?: string;
  onChange: (customsIncluded: boolean) => void;
}

export function ListingCustomsField({ availableByOrder, value, error, onChange }: Props) {
  const { t } = useI18n();
  if (!availableByOrder) return null;

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-gray-700">
        {t('listing.customs.label')}
        <span className="ml-1 text-red-500">*</span>
      </p>
      <p className="text-xs text-gray-500">{t('listing.customs.hint')}</p>
      <RadioGroup
        name="customsIncluded"
        value={value == null ? '' : value ? 'yes' : 'no'}
        aria-invalid={error ? true : undefined}
        onValueChange={(next) => onChange(next === 'yes')}
      >
        <RadioGroupItem value="yes" label={t('listing.customs.included')} />
        <RadioGroupItem value="no" label={t('listing.customs.notIncluded')} />
      </RadioGroup>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
