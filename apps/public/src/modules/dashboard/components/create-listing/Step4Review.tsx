'use client';

import { useMemo, useState } from 'react';
import { Badge, Alert } from '@/design-system';
import { VideoIcon } from '@cars/ui/icons';
import { MediaPreviewLightbox } from '@cars/ui/listing-media';
import { RichTextViewer, isEmptyHtml } from '@cars/ui/rich-text-editor';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useSalonActive } from '@/modules/dashboard/hooks/useSalonActive';
import { formatMileage, formatPrice, FUEL_TYPE_LABELS, TRANSMISSION_LABELS, CONDITION_LABELS } from '@cars/shared';
import { cn } from '@/design-system';
import type { ListingFormState } from './listingFormSchema';
import { deriveConditionFromMileage } from './listingFormSchema';

interface Props {
  form: ListingFormState;
  showGuestHint?: boolean;
}

const THUMB = 'h-[72px] w-[72px]';

export function Step4Review({ form, showGuestHint }: Props) {
  const { t } = useI18n();
  const salonActive = useSalonActive();
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const lightboxItems = useMemo(
    () => [
      ...form.imageUrls.map((url) => ({ type: 'image' as const, url })),
      ...(form.videoUrl ? [{ type: 'video' as const, url: form.videoUrl }] : []),
    ],
    [form.imageUrls, form.videoUrl],
  );

  const specs: { label: string; value: string | number | undefined }[] = [
    { label: t('car.year'), value: form.year },
    { label: t('car.price'), value: form.price ? formatPrice(Number(form.price), form.priceCurrency) : '' },
    { label: `${t('car.mileage')} (km)`, value: form.mileage !== '' ? formatMileage(Number(form.mileage)) : '' },
    { label: t('car.fuel'), value: form.fuelType ? FUEL_TYPE_LABELS[form.fuelType] : '' },
    { label: t('car.transmission'), value: form.transmission ? TRANSMISSION_LABELS[form.transmission] : '' },
    { label: t('car.condition'), value: CONDITION_LABELS[deriveConditionFromMileage(form.mileage)] },
    { label: t('car.condition.hasHit'), value: form.hasHit ? t('common.yes') : '' },
    { label: t('car.condition.painted'), value: form.painted ? t('common.yes') : '' },
    { label: t('car.condition.forParts'), value: form.forParts ? t('common.yes') : '' },
    { label: t('car.color'), value: form.color },
    { label: t('car.location'), value: form.location },
    { label: t('car.engine'), value: form.engineSize ? `${form.engineSize}L` : undefined },
    { label: t('car.hp'), value: form.horsepower ? `${form.horsepower} hp` : undefined },
    { label: t('car.vin'), value: form.vin },
    { label: t('listing.contact.name'), value: form.contactName },
    { label: t('listing.contact.phone'), value: form.contactPhone },
  ].filter((s) => s.value);

  const activeBadges: string[] = useMemo(
    () =>
      [
        form.isOfficial ? t('badge.official') : '',
        !form.availableByOrder && (salonActive || form.hasShowroom) ? t('badge.showroom') : '',
        form.vinVerified ? t('badge.vin') : '',
        form.availableByOrder ? t('badge.order') : '',
        form.creditAvailable ? t('badge.credit') : '',
        form.barterPossible ? t('badge.barter') : '',
      ].filter(Boolean),
    [form, salonActive, t],
  );

  function openAt(index: number) {
    setLightboxIndex(index);
    setLightboxOpen(true);
  }

  return (
    <div className="space-y-6">
      {showGuestHint && (
        <Alert variant="info">{t('listing.publish.guestHint')}</Alert>
      )}
      <div className="rounded-xl border border-primary-100 bg-primary-50/40 p-4 text-sm text-primary-700">
        {t('listing.create.reviewHint')}
      </div>

      {lightboxItems.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700">
            {t('listing.review.photoCount', { count: String(form.imageUrls.length) })}
            {form.videoUrl ? ` · ${t('listing.media.previewVideo')}` : ''}
          </p>
          <div className="flex flex-wrap gap-2">
            {form.imageUrls.map((url, index) => (
              <button
                key={url}
                type="button"
                onClick={() => openAt(index)}
                aria-label={t('listing.gallery.openFullscreen')}
                className={cn(
                  THUMB,
                  'relative shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-100',
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-full w-full object-cover" />
                {index === 0 && (
                  <span className="absolute left-1 top-1 rounded bg-primary-600 px-1 py-0.5 text-[8px] font-bold text-white">
                    {t('listing.media.primaryBadge')}
                  </span>
                )}
              </button>
            ))}
            {form.videoUrl && (
              <button
                type="button"
                onClick={() => openAt(form.imageUrls.length)}
                aria-label={t('listing.gallery.openFullscreen')}
                className={cn(
                  THUMB,
                  'relative shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-900',
                )}
              >
                <video
                  src={form.videoUrl}
                  muted
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <VideoIcon size={20} className="text-white" />
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-xl font-bold text-gray-900">
          {form.make} {form.model} {form.year}
        </h2>
        {form.price && (
          <p className="mt-1 text-2xl font-bold text-primary-600">
            {formatPrice(Number(form.price), form.priceCurrency)}
          </p>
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

      <MediaPreviewLightbox
        open={lightboxOpen && lightboxItems.length > 0}
        items={lightboxItems}
        index={Math.min(lightboxIndex, Math.max(0, lightboxItems.length - 1))}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxOpen(false)}
        labels={{
          openFullscreen: t('listing.gallery.openFullscreen'),
          close: t('listing.gallery.close'),
          previous: t('common.previous'),
          next: t('common.next'),
          photoOf: (current, total) =>
            t('listing.gallery.photoOf', {
              current: String(current),
              total: String(total),
            }),
        }}
      />
    </div>
  );
}
