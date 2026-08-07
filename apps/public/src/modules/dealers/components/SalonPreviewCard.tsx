'use client';

import { BadgeCheckIcon, BuildingIcon, ClockIcon, LocationIcon, PhoneIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { ListingImage } from '@/shared/components/ListingImage';
import { DealerCoverSlider } from '@/modules/dealers/components/DealerCoverSlider';

export interface SalonPreviewData {
  coverUrls: string[];
  logoUrl?: string | null;
  companyName?: string | null;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  workingHours?: string | null;
  description?: string | null;
  verified?: boolean;
}

/** How the public salon page will look, given a resolved (draft or published) profile. */
export function SalonPreviewCard({ data }: { data: SalonPreviewData }) {
  const { t } = useI18n();
  const { coverUrls, logoUrl, companyName, address, city, phone, workingHours, description, verified } = data;

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200">
      <div className="relative h-36 bg-gradient-to-br from-slate-200 via-slate-100 to-orange-50 sm:h-44">
        <DealerCoverSlider
          urls={coverUrls}
          alt={companyName ?? ''}
          labels={{
            previous: t('common.previous'),
            next: t('common.next'),
            photoOf: t('listing.gallery.photoOf'),
          }}
        />
      </div>
      <div className="relative px-4 pb-4">
        <div className="relative z-10 -mt-10 flex items-end gap-3">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border-[3px] border-white bg-white shadow-md">
            {logoUrl ? (
              <ListingImage
                src={logoUrl}
                alt={companyName ?? ''}
                fill
                className="object-contain p-1.5"
                sizes="80px"
              />
            ) : (
              <BuildingIcon size={32} className="text-gray-300" />
            )}
          </div>
          <div className="min-w-0 flex-1 pb-0.5">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-lg font-bold text-gray-900">
                {companyName || t('dash.salon.form.companyName')}
              </p>
              {verified && (
                <span
                  className="inline-flex shrink-0 text-emerald-600"
                  title={t('dealer.verified')}
                  aria-label={t('dealer.verified')}
                >
                  <BadgeCheckIcon size={18} />
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500">{t('dash.salon.preview.hint')}</p>
          </div>
        </div>
        <div className="mt-3 space-y-2 text-sm text-gray-700">
          {(address || city) && (
            <p className="flex items-start gap-2">
              <LocationIcon size={16} className="mt-0.5 shrink-0 text-primary-500" />
              <span>{[address, city].filter(Boolean).join(' · ')}</span>
            </p>
          )}
          {phone && (
            <p className="flex items-center gap-2">
              <PhoneIcon size={16} className="shrink-0 text-primary-500" />
              <span>{phone}</span>
            </p>
          )}
          {workingHours && (
            <p className="flex items-start gap-2">
              <ClockIcon size={16} className="mt-0.5 shrink-0 text-primary-500" />
              <span className="whitespace-pre-wrap">{workingHours}</span>
            </p>
          )}
          {description && <p className="whitespace-pre-wrap text-gray-600">{description}</p>}
        </div>
      </div>
    </div>
  );
}
