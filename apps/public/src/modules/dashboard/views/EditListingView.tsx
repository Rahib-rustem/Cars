'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Alert, FormPageSkeleton } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { AsyncStatus } from '@cars/types';
import type { Car, VehicleMeta } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import { apiClient } from '@/shared/libs/api';
import { dashboardApi } from '../services/dashboardApi';
import { hydrateListingCatalog } from '../services/hydrateListingCatalog';
import { vehicleCatalogApi } from '../services/vehicleCatalogApi';
import {
  EMPTY_FORM,
  formToRequest,
  validateListingEdit,
  type ListingFormState,
} from '../components/create-listing/listingFormSchema';
import { useVehicleCascadeProfile } from '../components/create-listing/useVehicleCascadeProfile';
import { Step2Specs } from '../components/create-listing/Step2Specs';
import { Step3Media } from '../components/create-listing/Step3Media';
import { ColorMenu } from '../components/create-listing/ColorMenu';
import { ListingResultModal } from '../components/create-listing/ListingResultModal';
import { RichTextEditor } from '@cars/ui/rich-text-editor';
import { getRichTextEditorLabels } from '@/shared/utils/richTextEditorLabels';

interface Props {
  listingId: number;
  successPath?: string;
}

function carToForm(car: Car): ListingFormState {
  return {
    make: car.make,
    makeId: '',
    model: car.model,
    modelId: '',
    year: String(car.year),
    condition: car.condition,
    bodyType: car.bodyType ?? '',
    bodyTypeId: '',
    generationId: car.generationId ?? '',
    generationName: '',
    fuelTypeId: '',
    drivetrainId: '',
    drivetrain: car.drivetrain ?? '',
    transmissionId: '',
    modificationId: car.modificationId ?? '',
    marketId: car.marketId ?? '',
    marketName: '',
    extras: car.extraCodes ?? [],
    color: car.color,
    price: String(car.price),
    priceCurrency: car.priceCurrency ?? 'AZN',
    mileage: String(car.mileage),
    mileageUnit: car.mileageUnit === 'mi' ? 'mi' : 'km',
    fuelType: car.fuelType,
    transmission: car.transmission,
    engineSize: car.engineSize ? String(car.engineSize / 1000) : '',
    horsepower: car.horsepower ? String(car.horsepower) : '',
    batteryCapacity: car.batteryCapacity ? String(car.batteryCapacity) : '',
    doors: car.doors ? String(car.doors) : '',
    seats: car.seats ? String(car.seats) : '',
    vin: car.vin ?? '',
    location: car.location ?? '',
    description: car.description ?? '',
    hasHit: Boolean(car.hasHit),
    painted: Boolean(car.painted),
    forParts: Boolean(car.forParts),
    contactName: car.contactName ?? '',
    contactPhone: car.contactPhone ?? '',
    contactEmail: car.contactEmail ?? '',
    isOfficial: car.isOfficial,
    hasShowroom: car.hasShowroom,
    vinVerified: car.vinVerified,
    availableByOrder: car.availableByOrder,
    // A listing turned by-order while editing starts "customs included", as a new one does.
    // No origin stored (pre-V101) → OTHER, which is also how those rows were computed.
    customsOrigin: car.customsOrigin ?? 'OTHER',
    creditAvailable: car.creditAvailable,
    barterPossible: car.barterPossible,
    imageUrls: car.media.filter((m) => m.mediaType === 'IMAGE').map((m) => m.url),
    videoUrl: car.media.find((m) => m.mediaType === 'VIDEO')?.url ?? '',
  };
}

export function EditListingView({ listingId, successPath = '/dashboard/listings' }: Props) {
  const router = useRouter();
  const { t } = useI18n();

  const [form, setForm] = useState<ListingFormState | null>(null);
  const [meta, setMeta] = useState<VehicleMeta | null>(null);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const [submitStatus, setSubmitStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [submitError, setSubmitError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [submitResult, setSubmitResult] = useState<Car | null>(null);
  /** A bulk-import draft: saving it with photos publishes it (→ review). */
  const [isDraft, setIsDraft] = useState(false);

  // Editing an existing listing always requires being signed in — uploads here are always
  // userId-scoped, so Step3Media never actually needs a draftId.
  async function ensureDraftId(): Promise<string | undefined> {
    return undefined;
  }

  useEffect(() => {
    vehicleCatalogApi.meta().then((res) => setMeta(res.data)).catch(() => setMeta(null));
  }, []);

  useEffect(() => {
    apiClient
      .get<Car>(`/cars/${listingId}`)
      .then(async (r) => {
        setIsDraft(r.data.status === 'DRAFT');
        const base = carToForm(r.data);
        const hydrated = await hydrateListingCatalog(base);
        setForm(hydrated);
      })
      // say why (not found / not yours / offline), not a bare "no data"
      .catch((err: unknown) => setLoadError(getApiErrorMessage(err, t('common.noData'), t)));
  }, [listingId, t]);

  const { profile } = useVehicleCascadeProfile(form ?? EMPTY_FORM);
  const hasCascade = Boolean(profile?.generations && profile.generations.length > 0);
  const hasMods = (profile?.modifications?.length ?? 0) > 0;
  const hasMarkets = (meta?.markets?.length ?? 0) > 0;

  if (loadError) return <Alert variant="error">{loadError}</Alert>;
  if (!form) return <FormPageSkeleton />;

  function patch(update: Partial<ListingFormState>) {
    setForm((f) => (f ? { ...f, ...update } : f));
  }

  async function handleSubmit() {
    if (!form) return;
    const current = form;
    const errors = validateListingEdit(current, hasCascade, { hasMods, hasMarkets });
    if (errors.length) {
      setFieldErrors(errors);
      setSubmitError(t('common.error'));
      return;
    }
    setFieldErrors([]);
    setSubmitStatus(AsyncStatus.LOADING);
    setSubmitError('');
    try {
      const updated = await dashboardApi.updateListing(listingId, formToRequest(current));
      setSubmitStatus(AsyncStatus.SUCCESS);
      // Listing is pending review; approve/reject arrives later via notifications
      setSubmitResult(updated);
    } catch (err: unknown) {
      setSubmitError(getApiErrorMessage(err, t('common.error'), t));
      setSubmitStatus(AsyncStatus.ERROR);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <nav className="mb-3 text-sm text-gray-500" aria-label={t('nav.breadcrumb')}>
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href={successPath} className="hover:text-primary-600 hover:underline">
                {t('account.myListings')}
              </Link>
            </li>
            <li aria-hidden className="text-gray-300">
              /
            </li>
            <li className="font-medium text-gray-700">{t('action.edit')}</li>
          </ol>
        </nav>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          {t('action.edit')} — {form.make} {form.model}
        </h1>
        <p className="mt-1 text-sm text-gray-500">{t('listing.edit.subtitle')}</p>
      </div>

      {isDraft && <Alert variant="info"><span data-testid="draft-banner">{t('listing.edit.draftBanner')}</span></Alert>}

      {/* Vehicle identity — read-only summary */}
      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-sm font-semibold text-gray-900">{t('listing.create.step.vehicle')}</h2>
        <p className="mt-0.5 text-xs text-gray-500">{t('listing.edit.vehicleLocked')}</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
              {t('car.make')}
            </dt>
            <dd className="mt-0.5 text-sm font-medium text-gray-900">{form.make}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
              {t('car.model')}
            </dt>
            <dd className="mt-0.5 text-sm font-medium text-gray-900">{form.model}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
              {t('car.year')}
            </dt>
            <dd className="mt-0.5 text-sm font-medium text-gray-900">{form.year}</dd>
          </div>
          {form.bodyType && (
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                {t('car.body')}
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-gray-900">{form.bodyType}</dd>
            </div>
          )}
          {form.generationName && (
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                {t('listing.create.generation')}
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-gray-900">{form.generationName}</dd>
            </div>
          )}
        </dl>
        <div className="mt-4 max-w-xs">
          <ColorMenu
            colors={meta?.colors ?? []}
            value={form.color}
            onChange={(color) => patch({ color })}
            error={fieldErrors.includes('color') ? t('car.color') : undefined}
          />
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-4 text-sm font-semibold text-gray-900">{t('listing.create.step.specs')}</h2>
        <Step2Specs
          form={form}
          errors={fieldErrors}
          onChange={patch}
          meta={meta}
          hideSuggestions
        />
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-4 text-sm font-semibold text-gray-900">{t('listing.create.step.media')}</h2>
        <Step3Media
          form={form}
          errors={fieldErrors}
          onChange={patch}
          ensureDraftId={ensureDraftId}
        />
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-4 text-sm font-semibold text-gray-900">{t('car.description')}</h2>
        <RichTextEditor
          placeholder={t('car.description.placeholder')}
          value={form.description}
          onChange={(description) => patch({ description })}
          labels={getRichTextEditorLabels(t)}
          minHeight={140}
        />
      </section>

      {submitError && <Alert variant="error">{submitError}</Alert>}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
        <Button type="button" variant="secondary" onClick={() => router.push(successPath)}>
          {t('action.cancel')}
        </Button>
        <Button
          type="button"
          onClick={() => void handleSubmit()}
          isLoading={submitStatus === AsyncStatus.LOADING}
        >
          {isDraft ? t('listing.edit.publishDraft') : t('action.save')}
        </Button>
      </div>

      <ListingResultModal
        result={submitResult}
        mode="edit"
        onClose={() => {
          setSubmitResult(null);
          router.push(successPath);
        }}
      />
    </div>
  );
}
