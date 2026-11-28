'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { InfoIcon } from '@cars/ui/icons';
import { useDismissOnOutside } from '@cars/ui/hooks/useDismissOnOutside';
import { Alert, Button, cn } from '@cars/ui';
import { AsyncStatus, type AuthResponse, type Car, type CreateCarRequest, type Role } from '@cars/types';
import { getApiErrorMessage, isNetworkOrTimeoutError } from '@cars/shared/errors';
import { splitDisplayName } from '@cars/shared';
import { useListingFormEnv } from './env/ListingFormEnv';
import { ListingDescriptionField } from './create-listing/ListingDescriptionField';
import {
  EMPTY_FORM,
  classifyCascadePatch,
  formToRequest,
  isVehicleCoreReady,
  validateDetails,
  validateStep3,
  type ListingFormState,
} from './create-listing/listingFormSchema';
import { ListingDetailsForm } from './create-listing/ListingDetailsForm';
import { ListingPriceLocationSection } from './create-listing/ListingPriceLocationSection';
import { ListingContactFields } from './create-listing/ListingContactFields';
import { useVehicleCascadeProfile } from './create-listing/useVehicleCascadeProfile';
import { Step3Media } from './create-listing/Step3Media';
import { Step4Review } from './create-listing/Step4Review';
import { PublishOtpModal } from './create-listing/PublishOtpModal';
import { ListingResultModal } from './create-listing/ListingResultModal';
import { CreateListingProgress } from './create-listing/CreateListingProgress';
import { useCatalogApi, useMediaApi } from './create-listing/listingFormApis';

type FormUser = NonNullable<ReturnType<typeof useListingFormEnv>['auth']['user']>;

export interface CreateListingFormProps {
  /**
   * Sends the finished listing. The site posts `/cars` (pending review); the admin panel posts
   * `/admin/cars` with the chosen salon/user (published at once).
   */
  submit: (request: CreateCarRequest) => Promise<Car>;
  /** Called when the user closes the result modal; `role` is who published (after a guest's OTP too). */
  onFinished: (created: Car, role: Role | undefined) => void;
  /**
   * Contact name/phone to prefill once the signed-in user is known (the site: session, account,
   * salon). Absent → nothing is prefilled (the admin panel: the admin is not the seller).
   */
  loadContactPrefill?: (user: FormUser) => Promise<Partial<ListingFormState>>;
  /**
   * A fixed contact that replaces and locks the contact fields (the admin panel: the chosen salon's
   * name and phone — the server shows a salon's own contact on its listings anyway). `null`/absent
   * → the fields are the user's to fill.
   */
  contactOverride?: { name: string; phone: string } | null;
  /** Shown above the vehicle section — the admin panel's "for which salon / user" picker. */
  ownerSection?: ReactNode;
}

/**
 * The whole create-listing flow — vehicle cascade, photos/video, price and location, description,
 * contact, review, publish (with the guest's OTP step) and the result. Moved from the site's
 * `CreateListingView` (2026-11-25) so the site and the admin panel run the same flow
 * (docs/REUSE_MAP.md A1); behaviour for the site is unchanged. Needs `ListingFormEnvProvider` above it.
 *
 * @param props - What differs per app: where the listing is sent, what happens after, contact
 *   prefill and the admin's owner picker. See {@link CreateListingFormProps}.
 * @returns The form, its OTP modal and its result modal.
 *
 * @example
 * <CreateListingForm
 *   submit={(request) => dashboardApi.createListing(request)}
 *   onFinished={(car, role) => router.push(role === 'DEALER' ? '/dashboard/listings' : '/account')}
 *   loadContactPrefill={loadSiteContactPrefill}
 * />
 */
export function CreateListingForm({
  submit,
  onFinished,
  loadContactPrefill,
  contactOverride = null,
  ownerSection,
}: CreateListingFormProps) {
  const [showInfo, setShowInfo] = useState(false);
  const infoRef = useRef<HTMLDivElement>(null);
  useDismissOnOutside(showInfo, infoRef, () => setShowInfo(false));
  const { t, auth, Link, ensureCsrf } = useListingFormEnv();
  const { user, login, isAuthenticated, isLoading: authLoading, patchUser } = auth;
  const vehicleCatalogApi = useCatalogApi();
  const { createMediaDraft } = useMediaApi();

  const [form, setForm] = useState<ListingFormState>(EMPTY_FORM);
  // True from the moment the user explicitly clears a cascade field until
  // they make a fresh pick anywhere — freezes the single-option auto-select
  // (useAutoSelectSingleOption) and the reveal-scroll it drives in
  // ListingDetailsForm. Without this, clearing e.g. fuel type reset every
  // field after it, and — since several of those often have only one real
  // option for this vehicle — auto-select immediately refilled them again
  // behind the user's back, scrolling the page further down as if a new
  // step had just been answered, right when the user had asked to change
  // something they'd already picked.
  const [cascadePaused, setCascadePaused] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const [validationAttempt, setValidationAttempt] = useState(0);
  const [submitStatus, setSubmitStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [submitError, setSubmitError] = useState('');
  const [showOtpGate, setShowOtpGate] = useState(false);
  const [hasMarkets, setHasMarkets] = useState(false);
  const [submitResult, setSubmitResult] = useState<Car | null>(null);
  const [resultRole, setResultRole] = useState<Role | undefined>(undefined);
  const contactAutofilledRef = useRef(false);
  const loadContactPrefillRef = useRef(loadContactPrefill);
  loadContactPrefillRef.current = loadContactPrefill;
  // Minted once, lazily, the first time a not-yet-signed-in guest picks a photo/video — scopes
  // every upload in this session to the same draft until the listing is published (see
  // Step3Media.ensureDraftId). Authenticated users never need this: their uploads are already
  // userId-scoped. A ref (not state) because minting it must never trigger a re-render, and the
  // in-flight promise itself has to be cached too — picking several files in quick succession
  // before the first /media/draft call resolves must share one draftId, not mint one each.
  const draftIdRef = useRef<string | null>(null);
  const draftIdPromiseRef = useRef<Promise<string> | null>(null);

  const { profile } = useVehicleCascadeProfile(form);
  const hasCascade = Boolean(profile?.generations && profile.generations.length > 0);
  const hasMods = (profile?.modifications?.length ?? 0) > 0;

  useEffect(() => {
    vehicleCatalogApi
      .meta()
      .then((res) => setHasMarkets((res.data.markets?.length ?? 0) > 0))
      .catch(() => setHasMarkets(false));
  }, [vehicleCatalogApi]);

  /** Logged-in users: autofill contact once, from what the app says (session + account/dealer profile on the site). */
  useEffect(() => {
    const load = loadContactPrefillRef.current;
    if (!load || authLoading || !user || contactAutofilledRef.current) return;

    let cancelled = false;

    async function autofillContact() {
      let prefill: Partial<ListingFormState>;
      try {
        prefill = await load!(user!);
      } catch (err) {
        // the user types the contact themselves; keep the real cause for debugging
        console.error('[create-listing] contact prefill failed', err);
        contactAutofilledRef.current = true;
        return;
      }

      if (cancelled || (!prefill.contactName && !prefill.contactPhone)) {
        contactAutofilledRef.current = true;
        return;
      }

      setForm((f) => ({
        ...f,
        contactName: f.contactName || prefill.contactName || '',
        contactPhone: f.contactPhone || prefill.contactPhone || '',
      }));
      contactAutofilledRef.current = true;
    }

    void autofillContact();
    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  /**
   * A fixed contact (the admin's chosen salon) replaces whatever was typed, and follows changes.
   * When it is taken away (salon → none), the salon's name/phone are cleared rather than left
   * behind as a private seller's contact.
   */
  const hadContactOverrideRef = useRef(false);
  const overrideName = contactOverride?.name ?? null;
  const overridePhone = contactOverride?.phone ?? null;
  useEffect(() => {
    if (overrideName !== null && overridePhone !== null) {
      hadContactOverrideRef.current = true;
      setForm((f) => ({ ...f, contactName: overrideName, contactPhone: overridePhone }));
    } else if (hadContactOverrideRef.current) {
      hadContactOverrideRef.current = false;
      setForm((f) => ({ ...f, contactName: '', contactPhone: '' }));
    }
  }, [overrideName, overridePhone]);

  const sectionsUnlocked = useMemo(
    () => isVehicleCoreReady(form, hasCascade, hasMods),
    [form, hasCascade, hasMods],
  );
  const detailsReady = useMemo(
    () => validateDetails(form, hasCascade, { hasMods, hasMarkets }).length === 0,
    [form, hasCascade, hasMods, hasMarkets],
  );
  const mediaReady = useMemo(
    () => validateStep3(form).length === 0,
    [form],
  );
  const priceReady = Boolean(form.price.trim() && form.mileage.trim() && form.location.trim());
  const contactReady = Boolean(form.contactName.trim() && form.contactPhone.trim());
  const vehiclePhaseDone = sectionsUnlocked && Boolean(form.color.trim());

  const progressSteps = useMemo(
    () => [
      { id: 'vehicle' as const, done: vehiclePhaseDone },
      { id: 'media' as const, done: mediaReady },
      { id: 'price' as const, done: priceReady },
      { id: 'contact' as const, done: contactReady },
      { id: 'publish' as const, done: detailsReady && mediaReady },
    ],
    [vehiclePhaseDone, mediaReady, priceReady, contactReady, detailsReady],
  );

  function patch(update: Partial<ListingFormState>) {
    const cascadeChange = classifyCascadePatch(update);
    if (cascadeChange === 'clear') setCascadePaused(true);
    else if (cascadeChange === 'pick') setCascadePaused(false);
    setForm((f) => ({ ...f, ...update }));
    setFieldErrors((prev) => {
      if (prev.length === 0) return prev;
      const next = { ...form, ...update };
      return validateDetails(next, hasCascade, { hasMods, hasMarkets }).filter((key) =>
        prev.includes(key)
      );
    });
  }

  /** Returns the draftId scoping a guest's uploads, undefined once signed in — see draftIdRef's
   * comment above. Caches both the resolved id and the in-flight mint so concurrent callers
   * (e.g. several photos picked in the same batch) share one draft instead of minting several.
   *
   * A signed-in user already has a CSRF cookie from their login/OTP call. A guest picking a
   * photo as their very first action on the site has never hit anything that mints one — every
   * presign/confirm/draft call is a CSRF-protected mutation, so without this, their first photo
   * pick would 403 before it ever reaches MediaService. */
  async function ensureDraftId(): Promise<string | undefined> {
    if (isAuthenticated) return undefined;
    if (draftIdRef.current) return draftIdRef.current;
    if (!draftIdPromiseRef.current) {
      draftIdPromiseRef.current = (ensureCsrf ? ensureCsrf() : Promise.resolve())
        .then(() => createMediaDraft())
        .then((id) => {
          draftIdRef.current = id;
          return id;
        })
        .catch((err) => {
          // Don't poison every future upload attempt on one transient failure (e.g. a dropped
          // connection) — clear the cache so the next pick retries the mint from scratch.
          draftIdPromiseRef.current = null;
          throw err;
        });
    }
    return draftIdPromiseRef.current;
  }

  function handlePublishClick() {
    setSubmitError('');
    const detailErrors = validateDetails(form, hasCascade, { hasMods, hasMarkets });
    const photoErrors = validateStep3(form);
    const allErrors = [...detailErrors, ...photoErrors];

    if (allErrors.length) {
      setFieldErrors(allErrors);
      setValidationAttempt((n) => n + 1);
      const contactError = allErrors.some((e) => e.startsWith('contact'));
      const priceError = allErrors.some(
        (e) => e === 'price' || e === 'mileage' || e === 'location' || e === 'orderSpecs' || e === 'customsOrigin',
      );
      window.requestAnimationFrame(() => {
        window.setTimeout(() => {
          const targetId = contactError
            ? 'listing-section-contact'
            : photoErrors.length && detailErrors.length === 0
              ? 'listing-section-photos'
              : priceError
                ? 'listing-section-price'
                : allErrors.includes('description')
                  ? 'listing-section-description'
                  : null;
          if (targetId) {
            document.getElementById(targetId)?.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
            });
          }
        }, 120);
      });
      return;
    }

    setFieldErrors([]);
    if (!isAuthenticated) {
      setShowOtpGate(true);
      return;
    }
    void publishListing();
  }

  async function publishListing(authRole?: AuthResponse['role']) {
    setSubmitStatus(AsyncStatus.LOADING);
    setSubmitError('');

    try {
      // Every image/video is already uploaded for real (S3/local, confirmed, trimmed server-side
      // if needed) by the time publish runs — guest and signed-in alike, see Step3Media's
      // ensureDraftId. The blob: filters here only guard the race of clicking publish while a
      // pick is still mid-upload (the button isn't disabled for that).
      const imageUrls = form.imageUrls.filter((u) => !u.startsWith('blob:'));
      const videoUrl = form.videoUrl.startsWith('blob:') ? '' : form.videoUrl;

      if (imageUrls.length === 0) {
        setFieldErrors(['photos']);
        setValidationAttempt((n) => n + 1);
        setSubmitStatus(AsyncStatus.ERROR);
        document.getElementById('listing-section-photos')?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        return;
      }

      const created = await submit(
        formToRequest({ ...form, imageUrls, videoUrl })
      );

      // Backend also persists contact name; refresh local session for next autofill. Only where
      // the app keeps one for the seller (the site) — the admin is not the listing's seller.
      const displayName = form.contactName.trim();
      if (displayName && patchUser) {
        const { firstName, lastName } = splitDisplayName(displayName);
        patchUser({ firstName, lastName });
      }

      setSubmitStatus(AsyncStatus.SUCCESS);
      setShowOtpGate(false);

      // Listing is created as pending; approve/reject arrives later via notifications
      setResultRole(authRole ?? user?.role);
      setSubmitResult(created);
    } catch (err: unknown) {
      setSubmitError(
        isNetworkOrTimeoutError(err) ? t('common.error.network') : getApiErrorMessage(err, t('common.error'), t),
      );
      setSubmitStatus(AsyncStatus.ERROR);
      // Real report: this could fail while the OTP modal was still open (a slow multi-image
      // publish can outlast the OTP flow) — it only ever closed on success, so the user was
      // left staring at a stale OTP screen with the actual error hidden behind it.
      setShowOtpGate(false);
    }
  }

  async function handleOtpVerified(response: AuthResponse) {
    login?.(response);
    await publishListing(response.role);
  }

  const publishing = submitStatus === AsyncStatus.LOADING;

  return (
    <>
      <div
        className={cn(
          'mx-auto w-full space-y-4',
          'max-w-2xl',
          sectionsUnlocked && 'pb-28 sm:pb-0',
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{t('listing.create.title')}</h1>
            <p className="mt-0.5 text-xs text-gray-500">{t('listing.create.freeNote')}</p>
          </div>
          <div ref={infoRef} className="relative shrink-0" onKeyDown={(event) => {
            if (event.key === 'Escape') { setShowInfo(false); event.stopPropagation(); }
          }}>
            <Button type="button" variant="ghost" className="h-10 w-10 p-0"
              aria-label={t('listing.create.infoTitle')} aria-expanded={showInfo}
              aria-controls={showInfo ? 'listing-info-popover' : undefined}
              onClick={() => setShowInfo((value) => !value)}>
              <InfoIcon size={20} />
            </Button>
            {showInfo && (
              <div id="listing-info-popover" role="note" aria-label={t('listing.create.infoTitle')}
                className="absolute right-0 top-full z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-gray-200 bg-white p-4 text-sm leading-relaxed text-gray-600 shadow-lg">
                <span aria-hidden="true" className="absolute -top-1.5 right-3.5 h-3 w-3 rotate-45 border-l border-t border-gray-200 bg-white" />
                <p className="mb-2 font-semibold text-gray-900">{t('listing.create.infoTitle')}</p>
                <p>{t('listing.create.subtitle')}</p>
                {/* an admin's listings skip the volume limits (createCarAsAdmin), so the note is not theirs;
                    a dealer's active salon has its own (ListingAbuseGuard salon quotas) */}
                {user?.role !== 'ADMIN' && (
                  <p className="mt-2">
                    {t(user?.role === 'DEALER' ? 'listing.create.limitsNoteDealer' : 'listing.create.limitsNote')}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <CreateListingProgress steps={progressSteps} />

        {ownerSection}

        <div id="listing-progress-vehicle" className="scroll-mt-28">
          <ListingDetailsForm
            form={form}
            errors={fieldErrors}
            validationAttempt={validationAttempt}
            cascadePaused={cascadePaused}
            onChange={patch}
          />
        </div>

        {sectionsUnlocked && (
          <div
            id="listing-section-photos"
            className="scroll-mt-28 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6"
          >
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t('listing.create.step.media')}
            </h2>
            {!isAuthenticated && (
              <Alert variant="info" className="mb-4">
                {t('listing.publish.guestHint')}
              </Alert>
            )}
            {/* the photo error itself is Step3Media's — one message, next to the photos */}
            <Step3Media
              form={form}
              errors={fieldErrors}
              onChange={patch}
              ensureDraftId={ensureDraftId}
            />
          </div>
        )}

        {sectionsUnlocked && (
          <ListingPriceLocationSection form={form} errors={fieldErrors} onChange={patch} />
        )}

        {sectionsUnlocked && (
          <div id="listing-section-description" className="scroll-mt-28 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('car.description')}</h2>
            <ListingDescriptionField value={form.description} onChange={(description) => patch({ description })} />
          </div>
        )}

        {sectionsUnlocked && (
          <div
            id="listing-section-contact"
            className="scroll-mt-28 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6"
          >
            <ListingContactFields
              form={form}
              errors={fieldErrors}
              onChange={patch}
              verifiedPhone={contactOverride ? contactOverride.phone : user?.phone}
              dealerLocked={contactOverride ? true : user?.role === 'DEALER'}
            />
          </div>
        )}

        {sectionsUnlocked && detailsReady && mediaReady && (
          <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t('listing.create.step.review')}
            </h2>
            <Step4Review
              form={form}
              showGuestHint={!isAuthenticated}
            />
          </div>
        )}

        {submitError && <Alert variant="error">{submitError}</Alert>}

        {sectionsUnlocked && (
          <div
            id="listing-section-publish"
            className="scroll-mt-28 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6"
          >
            <p className="mb-4 text-sm leading-relaxed text-gray-600">
              {t('listing.create.agreePrefix')}{' '}
              <Link
                href="/sehifeler/istifade-shertleri"
                className="text-primary-700 font-medium underline-offset-2 hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('listing.create.agreeTerms')}
              </Link>{' '}
              {t('listing.create.agreeAnd')}{' '}
              <Link
                href="/sehifeler/qaydalar"
                className="text-primary-700 font-medium underline-offset-2 hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('listing.create.agreeRules')}
              </Link>{' '}
              {t('listing.create.agreeSuffix')}
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-gray-500">{t('listing.create.submitHint')}</p>
              <Button
                type="button"
                onClick={handlePublishClick}
                isLoading={publishing}
                className="hidden w-full sm:inline-flex sm:w-auto sm:min-w-[200px]"
              >
                {t('listing.create.publish')}
              </Button>
            </div>
          </div>
        )}
      </div>

      {sectionsUnlocked && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm sm:hidden">
          <div className="mx-auto flex max-w-5xl items-center gap-3">
            <p className="min-w-0 flex-1 truncate text-xs text-gray-500">
              {detailsReady && mediaReady
                ? t('listing.create.readyToPublish')
                : t('listing.create.validationHint')}
            </p>
            <Button
              type="button"
              onClick={handlePublishClick}
              isLoading={publishing}
              className="shrink-0 min-w-[140px]"
            >
              {t('listing.create.publish')}
            </Button>
          </div>
        </div>
      )}

      <PublishOtpModal
        open={showOtpGate}
        onClose={() => setShowOtpGate(false)}
        onVerified={handleOtpVerified}
        publishing={publishing}
      />

      <ListingResultModal
        result={submitResult}
        onClose={() => {
          const created = submitResult;
          setSubmitResult(null);
          if (created) onFinished(created, resultRole);
        }}
      />
    </>
  );
}
