'use client';

import { useMemo, useState } from 'react';
import { Badge, Alert } from '@/design-system';
import { CarIcon, ImageIcon, VideoIcon } from '@cars/ui/icons';
import { RichTextViewer, isEmptyHtml } from '@cars/ui/rich-text-editor';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatPrice } from '@cars/shared';
import { FUEL_TYPE_LABELS, TRANSMISSION_LABELS, CONDITION_LABELS } from '@cars/shared';
import { cn } from '@/design-system';
import type { ListingFormState } from './listingFormSchema';
import { deriveConditionFromMileage } from './listingFormSchema';

interface Props {
  form: ListingFormState;
  showGuestHint?: boolean;
}

export function Step4Review({ form, showGuestHint }: Props) {
  const { t } = useI18n();
  const [previewMode, setPreviewMode] = useState<'photo' | 'video'>(form.videoUrl ? 'video' : 'photo');
  const [previewIndex, setPreviewIndex] = useState(0);

  const activePhoto = form.imageUrls[previewIndex] ?? form.imageUrls[0];

  const specs: { label: string; value: string | number | undefined }[] = [
    { label: t('car.year'), value: form.year },
    { label: t('car.price'), value: form.price ? formatPrice(Number(form.price)) : '' },
    { label: `${t('car.mileage')} (km)`, value: form.mileage },
    { label: t('car.fuel'), value: form.fuelType ? FUEL_TYPE_LABELS[form.fuelType] : '' },
    { label: t('car.transmission'), value: form.transmission ? TRANSMISSION_LABELS[form.transmission] : '' },
    { label: t('car.condition'), value: CONDITION_LABELS[deriveConditionFromMileage(form.mileage)] },
    { label: t('car.color'), value: form.color },
    { label: t('car.location'), value: form.location },
    { label: t('car.engine'), value: form.engineSize ? `${form.engineSize}L` : undefined },
    { label: t('car.hp'), value: form.horsepower ? `${form.horsepower} hp` : undefined },
    { label: t('car.vin'), value: form.vin },
  ].filter((s) => s.value);

  const activeBadges: string[] = useMemo(
    () =>
      [
        form.isOfficial ? t('badge.official') : '',
        form.hasShowroom ? t('badge.showroom') : '',
        form.vinVerified ? t('badge.vin') : '',
        form.availableByOrder ? t('badge.order') : '',
        form.creditAvailable ? t('badge.credit') : '',
        form.barterPossible ? t('badge.barter') : '',
      ].filter(Boolean),
    [form, t],
  );

  return (
    <div className="space-y-6">
      {showGuestHint && (
        <Alert variant="info">{t('listing.publish.guestHint')}</Alert>
      )}
      <div className="rounded-xl border border-primary-100 bg-primary-50/40 p-4 text-sm text-primary-700">
        {t('listing.create.reviewHint')}
      </div>

      {/* Gallery preview */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-950 shadow-sm">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setPreviewMode('photo')}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                previewMode === 'photo' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white',
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                <ImageIcon size={14} />
                {t('listing.media.previewPhoto')}
              </span>
            </button>
            {form.videoUrl && (
              <button
                type="button"
                onClick={() => setPreviewMode('video')}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  previewMode === 'video' ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white',
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <VideoIcon size={14} />
                  {t('listing.media.previewVideo')}
                </span>
              </button>
            )}
          </div>
          <span className="text-xs text-white/50">
            {t('listing.review.photoCount', { count: String(form.imageUrls.length) })}
          </span>
        </div>

        <div className="relative aspect-[16/10] bg-gray-900">
          {previewMode === 'video' && form.videoUrl ? (
            <video src={form.videoUrl} controls playsInline className="h-full w-full object-contain" />
          ) : activePhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={activePhoto} alt="" className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-600">
              <CarIcon size={64} strokeWidth={0.75} />
            </div>
          )}
        </div>
      </div>

      {form.imageUrls.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {form.imageUrls.map((url, index) => (
            <button
              key={url}
              type="button"
              onClick={() => {
                setPreviewIndex(index);
                setPreviewMode('photo');
              }}
              className={cn(
                'relative shrink-0 overflow-hidden rounded-lg border-2',
                previewIndex === index && previewMode === 'photo' ? 'border-primary-600' : 'border-transparent',
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-16 w-16 object-cover" />
              {index === 0 && (
                <span className="absolute left-0.5 top-0.5 rounded bg-primary-600 px-1 py-0.5 text-[8px] font-bold text-white">
                  {t('listing.media.primaryBadge')}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <div>
        <h2 className="text-xl font-bold text-gray-900">
          {form.make} {form.model} {form.year}
        </h2>
        {form.price && (
          <p className="mt-1 text-2xl font-bold text-primary-600">{formatPrice(Number(form.price))}</p>
        )}
      </div>

      {activeBadges.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {activeBadges.map((b) => (
            <Badge key={b} variant="blue">
              {b}
            </Badge>
          ))}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {specs.map((s) => (
          <div key={s.label} className="rounded-lg bg-gray-50 px-3 py-2">
            <dt className="text-xs text-gray-400">{s.label}</dt>
            <dd className="mt-0.5 text-sm font-medium text-gray-900">{s.value}</dd>
          </div>
        ))}
      </dl>

      {!isEmptyHtml(form.description) && (
        <div>
          <p className="mb-1 text-sm font-medium text-gray-700">{t('car.description')}</p>
          <RichTextViewer html={form.description} className="text-gray-600" />
        </div>
      )}
    </div>
  );
}
