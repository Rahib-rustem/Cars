'use client';

import { BuildingIcon, ClockIcon, LocationIcon, PhoneIcon, VerifiedBadgeIcon } from '@cars/ui/icons';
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

/** Mirrors the real public salon page (DealerDetailView) so the preview matches 1:1. */
export function SalonPreviewCard({ data }: { data: SalonPreviewData }) {
  const { t } = useI18n();
  const { coverUrls, logoUrl, companyName, address, city, phone, workingHours, description, verified } = data;

  return (
    <article className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="relative h-44 bg-gradient-to-br from-slate-200 via-slate-100 to-orange-50 sm:h-56 lg:h-64">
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

      <div className="px-4 sm:px-6 lg:px-8">
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
          <div className="relative z-10 -mt-12 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border-[3px] border-white bg-white shadow-lg sm:-mt-16 sm:h-28 sm:w-28">
            {logoUrl ? (
              <ListingImage
                src={logoUrl}
                alt={companyName ?? ''}
                fill
                className="object-contain p-2"
                sizes="112px"
              />
            ) : (
              <BuildingIcon size={40} className="text-gray-300" />
            )}
          </div>
          <div className="min-w-0 flex-1 pt-1 sm:pb-0.5 sm:pt-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                {companyName || t('dash.salon.form.companyName')}
              </h2>
              <span
                className={`inline-flex shrink-0 ${verified ? 'text-primary-600' : 'text-gray-300'}`}
                title={verified ? t('dealer.verified') : t('dealer.notVerified')}
                aria-label={verified ? t('dealer.verified') : t('dealer.notVerified')}
              >
                <VerifiedBadgeIcon size={24} />
              </span>
            </div>
            <p className="mt-2 text-sm text-gray-500">{t('dash.salon.preview.hint')}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-5 px-4 pb-6 sm:px-6 lg:px-8 lg:pb-8">
        <div className="grid gap-3 sm:grid-cols-2">
          {(address || city) && (
            <div className="flex items-start gap-3 rounded-lg bg-gray-50 px-3.5 py-3">
              <LocationIcon size={18} className="mt-0.5 shrink-0 text-primary-500" />
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                  {t('dealer.location')}
                </p>
                {address && (
                  <p className="mt-0.5 text-sm font-medium leading-snug text-gray-800">{address}</p>
                )}
                {city && (
                  <p className={`text-sm text-gray-500 ${address ? 'mt-0.5' : 'mt-0.5 font-medium text-gray-800'}`}>
                    {city}
                  </p>
                )}
              </div>
            </div>
          )}

          {phone && (
            <div className="flex items-start gap-3 rounded-lg bg-gray-50 px-3.5 py-3">
              <PhoneIcon size={18} className="mt-0.5 shrink-0 text-primary-500" />
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                  {t('dash.salon.form.phone')}
                </p>
                <p className="mt-0.5 text-sm font-medium leading-snug text-gray-800">{phone}</p>
              </div>
            </div>
          )}

          {workingHours && (
            <div className="flex items-start gap-3 rounded-lg bg-gray-50 px-3.5 py-3 sm:col-span-2">
              <ClockIcon size={18} className="mt-0.5 shrink-0 text-primary-500" />
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                  {t('account.workingHours')}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap text-sm font-medium leading-snug text-gray-800">
                  {workingHours}
                </p>
              </div>
            </div>
          )}
        </div>

        {description && (
          <div className="border-t border-gray-100 pt-5">
            <h3 className="text-sm font-semibold text-gray-900">{t('dealer.about')}</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-600 sm:text-[15px]">
              {description}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
