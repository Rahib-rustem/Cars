'use client';

import { useState } from 'react';
import { Button, Input, cn } from '@cars/ui';
import { Modal } from '@cars/ui/overlays';
import { useListingFormI18n } from '../env/ListingFormEnv';
import { normalizeVin, type ListingFormState } from './listingFormSchema';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
  className?: string;
}

const FLAGS = [
  {
    key: 'hasHit' as const,
    titleKey: 'car.condition.hasHit' as const,
    hintKey: 'car.condition.hasHit.hint' as const,
  },
  {
    key: 'painted' as const,
    titleKey: 'car.condition.painted' as const,
    hintKey: 'car.condition.painted.hint' as const,
  },
  {
    key: 'forParts' as const,
    titleKey: 'car.condition.forParts' as const,
    hintKey: 'car.condition.forParts.hint' as const,
  },
];

/** Condition toggles — same selected token as ChipPicker / Make tiles. */
export function VehicleConditionFields({ form, errors, onChange, className }: Props) {
  const { t } = useListingFormI18n();
  const [vinHelpOpen, setVinHelpOpen] = useState(false);

  return (
    <div className={cn('space-y-5', className)}>
      <div className="flex flex-col gap-2">
        {FLAGS.map(({ key, titleKey, hintKey }) => {
          const checked = form[key];
          return (
            <Button
              key={key}
              type="button"
              variant="ghost"
              aria-pressed={checked}
              onClick={() => onChange({ [key]: !checked })}
              className={cn(
                '!h-auto w-full items-start justify-between gap-3 rounded-xl border px-4 py-3 text-left shadow-none whitespace-normal',
                checked
                  ? 'border-primary-500 bg-primary-50 text-primary-800 hover:bg-primary-50'
                  : 'border-gray-100 bg-white text-gray-800 hover:border-primary-200 hover:bg-primary-50/40',
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-snug">{t(titleKey)}</span>
                <span
                  className={cn(
                    'mt-0.5 block text-xs font-normal leading-snug',
                    checked ? 'text-primary-700/80' : 'text-gray-500',
                  )}
                >
                  {t(hintKey)}
                </span>
              </span>
              <span
                className={cn(
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 text-[11px] font-bold',
                  checked
                    ? 'border-primary-500 bg-primary-500 text-white'
                    : 'border-gray-300 bg-white text-transparent',
                )}
                aria-hidden
              >
                ✓
              </span>
            </Button>
          );
        })}
      </div>
      {errors.includes('condition') ? (
        <p className="text-sm font-medium text-red-600">
          {t('listing.validation.newCondition')}
        </p>
      ) : null}

      <div className="space-y-1.5">
        <Input
          label={`${t('car.vin')} (${t('car.vin.optional')})`}
          type="text"
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          placeholder={t('car.vin.placeholder')}
          value={form.vin}
          onChange={(e) => onChange({ vin: normalizeVin(e.target.value).slice(0, 17) })}
          maxLength={17}
          error={errors.includes('vin') ? t('listing.validation.vin') : undefined}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-auto px-0 py-0 text-sm font-medium text-sky-700 hover:bg-transparent hover:text-sky-800 hover:underline"
          onClick={() => setVinHelpOpen(true)}
        >
          {t('car.vin.whereToFind')}
        </Button>
      </div>

      <Modal
        open={vinHelpOpen}
        onClose={() => setVinHelpOpen(false)}
        title={t('car.vin.whereToFind')}
        className="max-w-lg"
      >
        <div className="space-y-3 px-5 py-4 text-sm leading-relaxed text-gray-600">
          <p>{t('car.vin.whereToFind.old')}</p>
          <p>{t('car.vin.whereToFind.new')}</p>
        </div>
      </Modal>
    </div>
  );
}
