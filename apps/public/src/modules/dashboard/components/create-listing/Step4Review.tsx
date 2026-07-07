'use client';

import Image from 'next/image';
import { Badge } from '@/design-system';
import { CarIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatPrice } from '@cars/shared';
import { FUEL_TYPE_LABELS, TRANSMISSION_LABELS, CONDITION_LABELS } from '@cars/shared';
import type { ListingFormState } from './listingFormSchema';

interface Props {
  form: ListingFormState;
}

export function Step4Review({ form }: Props) {
  const { t } = useI18n();

  const specs: { label: string; value: string | number | undefined }[] = [
    { label: t('car.year'),         value: form.year },
    { label: t('car.price'),        value: form.price ? formatPrice(Number(form.price)) : '' },
    { label: `${t('car.mileage')} (km)`, value: form.mileage },
    { label: t('car.fuel'),         value: form.fuelType ? FUEL_TYPE_LABELS[form.fuelType] : '' },
    { label: t('car.transmission'), value: form.transmission ? TRANSMISSION_LABELS[form.transmission] : '' },
    { label: t('car.condition'),    value: form.condition ? CONDITION_LABELS[form.condition] : '' },
    { label: t('car.color'),        value: form.color },
    { label: t('car.location'),     value: form.location },
    { label: t('car.engine'),       value: form.engineSize ? `${form.engineSize}L` : undefined },
    { label: t('car.hp'),           value: form.horsepower ? `${form.horsepower} hp` : undefined },
    { label: t('car.vin'),          value: form.vin },
  ].filter((s) => s.value);

  const activeBadges: string[] = [
    form.isOfficial       ? t('badge.official') : '',
    form.hasShowroom      ? t('badge.showroom')  : '',
    form.vinVerified      ? t('badge.vin')       : '',
    form.availableByOrder ? t('badge.order')     : '',
    form.creditAvailable  ? t('badge.credit')    : '',
    form.barterPossible   ? t('badge.barter')    : '',
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-primary-100 bg-primary-50/40 p-4 text-sm text-primary-700">
        Məlumatları yoxlayın və "Elan yayımla" düyməsini basın. Elanınız moderasiyadan keçdikdən sonra aktiv olacaq.
      </div>

      {/* Primary image preview */}
      <div className="relative aspect-[16/9] max-w-sm overflow-hidden rounded-xl bg-gray-100">
        {form.imageUrls[0] ? (
          <Image src={form.imageUrls[0]} alt="" fill className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-300">
            <CarIcon size={64} strokeWidth={0.75} />
          </div>
        )}
        <span className="absolute right-2 top-2 rounded-full bg-white/80 px-2 py-0.5 text-xs font-medium text-gray-700 backdrop-blur-sm">
          {form.imageUrls.length} şəkil
        </span>
      </div>

      {/* Title + price */}
      <div>
        <h2 className="text-xl font-bold text-gray-900">
          {form.make} {form.model} {form.year}
        </h2>
        {form.price && (
          <p className="mt-1 text-2xl font-bold text-primary-600">{formatPrice(Number(form.price))}</p>
        )}
      </div>

      {/* Badges */}
      {activeBadges.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {activeBadges.map((b) => <Badge key={b} variant="blue">{b}</Badge>)}
        </div>
      )}

      {/* Specs grid */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {specs.map((s) => (
          <div key={s.label} className="rounded-lg bg-gray-50 px-3 py-2">
            <dt className="text-xs text-gray-400">{s.label}</dt>
            <dd className="mt-0.5 text-sm font-medium text-gray-900">{s.value}</dd>
          </div>
        ))}
      </dl>

      {/* Description preview */}
      {form.description && (
        <div>
          <p className="mb-1 text-sm font-medium text-gray-700">{t('car.description')}</p>
          <p className="whitespace-pre-wrap text-sm text-gray-600">{form.description}</p>
        </div>
      )}
    </div>
  );
}
