'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Button, FormPageSkeleton } from '@cars/ui/components';
import { RichTextEditor, getRichTextEditorLabels } from '@cars/ui/rich-text-editor';
import { AsyncStatus, type Car, type CreateCarRequest, type VehicleMeta } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useListingFormI18n } from './env/ListingFormEnv';
import {
  EMPTY_FORM,
  formToRequest,
  listingToForm,
  validateListingEdit,
  type ListingFormState,
} from './create-listing/listingFormSchema';
import { hydrateListingCatalog } from './create-listing/hydrateListingCatalog';
import { useVehicleCascadeProfile } from './create-listing/useVehicleCascadeProfile';
import { Step2Specs } from './create-listing/Step2Specs';
import { Step3Media } from './create-listing/Step3Media';
import { ColorMenu } from './create-listing/ColorMenu';
import { ListingResultModal } from './create-listing/ListingResultModal';
import { useCatalogApi } from './create-listing/listingFormApis';

export interface EditListingFormProps {
  /** Which listing — the form (re)loads when it changes. */
  listingId: number;
  /** Loads the full listing: `GET /cars/{id}` (the site; also the admin panel — it returns every field). */
  load: (listingId: number) => Promise<Car>;
  /** Saves it: the site `PUT /cars/{id}` (owner/team only), the admin panel `PUT /admin/cars/{id}`. */
  submit: (listingId: number, request: CreateCarRequest) => Promise<Car>;
  /** Leaves the page — on "Cancel" and after the result modal closes. */
  onDone: () => void;
  /** The way back above the title, as the app's own link ("Elanlarım" on the site, "Elanlar" in admin). */
  breadcrumb: ReactNode;
}

/**
 * Editing a saved listing: the vehicle identity is locked (make, model, year, body, generation),
 * colour, specs, price, badges, contact, photos/video and description are editable; saving sends
 * it back to review (the server sets PENDING_REVIEW). Moved from the site's `EditListingView`
 * (2026-11-25) so the admin panel edits through the same form (docs/REUSE_MAP.md A1). Needs
 * `ListingFormEnvProvider` above it.
 *
 * @param props - See {@link EditListingFormProps}.
 * @returns The edit page body, or its loading skeleton / load error.
 *
 * @example
 * <EditListingForm
 *   listingId={205}
 *   load={(id) => apiClient.get<Car>(`/cars/${id}`).then((r) => r.data)}
 *   submit={(id, request) => dashboardApi.updateListing(id, request)}
 *   onDone={() => router.push('/dashboard/listings')}
 *   breadcrumb={<Link href="/dashboard/listings">Elanlarım</Link>}
 * />
 */
export function EditListingForm({ listingId, load, submit, onDone, breadcrumb }: EditListingFormProps) {
  const { t } = useListingFormI18n();
  const vehicleCatalogApi = useCatalogApi();
  // the app's loader may be a new function each render; only a new listingId reloads
  const loadRef = useRef(load);
  loadRef.current = load;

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
  }, [vehicleCatalogApi]);

  useEffect(() => {
    loadRef.current(listingId)
      .then(async (car) => {
        setIsDraft(car.status === 'DRAFT');
        const base = listingToForm(car);
        const hydrated = await hydrateListingCatalog(vehicleCatalogApi, base);
        setForm(hydrated);
      })
      // say why (not found / not yours / offline), not a bare "no data"
      .catch((err: unknown) => setLoadError(getApiErrorMessage(err, t('common.noData'), t)));
  }, [listingId, t, vehicleCatalogApi]);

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
      const updated = await submit(listingId, formToRequest(current));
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
            <li>{breadcrumb}</li>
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
        <Button type="button" variant="secondary" onClick={onDone}>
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
          onDone();
        }}
      />
    </div>
  );
}
