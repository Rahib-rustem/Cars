'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Alert } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { cn } from '@/design-system';
import { AsyncStatus, type AuthResponse, type Car } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import { dashboardApi } from '../services/dashboardApi';
import { accountApi } from '@/modules/account/services/accountApi';
import {
  EMPTY_FORM,
  contactPrefillFromUser,
  mergeContactPrefill,
  formToRequest,
  validateDetails,
  validateStep3,
  type ListingFormState,
} from '../components/create-listing/listingFormSchema';
import { ListingDetailsForm } from '../components/create-listing/ListingDetailsForm';
import { ListingContactFields } from '../components/create-listing/ListingContactFields';
import { useVehicleCascadeProfile } from '../components/create-listing/useVehicleCascadeProfile';
import { Step3Media } from '../components/create-listing/Step3Media';
import { Step4Review } from '../components/create-listing/Step4Review';
import { PublishOtpModal } from '../components/create-listing/PublishOtpModal';
import { ListingResultModal } from '../components/create-listing/ListingResultModal';
import { uploadPendingMedia } from '@/shared/hooks/useMediaUpload';
import { vehicleCatalogApi } from '../services/vehicleCatalogApi';
import { RichTextEditor } from '@cars/ui/rich-text-editor';
import { getRichTextEditorLabels } from '@/shared/utils/richTextEditorLabels';

interface CreateListingViewProps {
  successPath?: string;
  wideMediaStep?: boolean;
}

export function CreateListingView({ successPath, wideMediaStep = false }: CreateListingViewProps) {
  const router = useRouter();
  const { t } = useI18n();
  const { user, login, isAuthenticated, isLoading: authLoading } = useAuth();

  const [form, setForm] = useState<ListingFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const [validationAttempt, setValidationAttempt] = useState(0);
  const [submitStatus, setSubmitStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [submitError, setSubmitError] = useState('');
  const [showOtpGate, setShowOtpGate] = useState(false);
  const [pendingImages, setPendingImages] = useState<File[]>([]);
  const [pendingVideo, setPendingVideo] = useState<File | null>(null);
  const [hasMarkets, setHasMarkets] = useState(false);
  const [submitResult, setSubmitResult] = useState<Car | null>(null);
  const [resultDestination, setResultDestination] = useState('/account');
  const contactAutofilledRef = useRef(false);

  const { profile } = useVehicleCascadeProfile(form);
  const hasCascade = Boolean(profile?.generations && profile.generations.length > 0);
  const hasMods = (profile?.modifications?.length ?? 0) > 0;

  useEffect(() => {
    vehicleCatalogApi
      .meta()
      .then((res) => setHasMarkets((res.data.markets?.length ?? 0) > 0))
      .catch(() => setHasMarkets(false));
  }, []);

  /** Logged-in users: autofill contact once from session + account/dealer profile. */
  useEffect(() => {
    if (authLoading || !user || contactAutofilledRef.current) return;

    let cancelled = false;

    async function autofillContact() {
      let prefill = contactPrefillFromUser(user!);

      try {
        const summary = await accountApi.getSummary();
        if (cancelled) return;
        const summaryName = `${summary.firstName} ${summary.lastName}`.trim();
        prefill = mergeContactPrefill(prefill, {
          name: summaryName || null,
          phone: summary.phone || null,
        });
      } catch {
        /* keep session prefill */
      }

      if (user!.role === 'DEALER') {
        try {
          const dealer = await dashboardApi.getMyProfile();
          if (cancelled) return;
          prefill = mergeContactPrefill(prefill, {
            name: dealer.companyName || null,
            phone: dealer.phone || null,
          });
        } catch {
          /* keep prior prefill */
        }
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

  const colorSelected = Boolean(form.color.trim());
  const detailsReady = useMemo(
    () => validateDetails(form, hasCascade, { hasMods, hasMarkets }).length === 0,
    [form, hasCascade, hasMods, hasMarkets]
  );
  const mediaReady = useMemo(
    () => validateStep3(form, pendingImages.length).length === 0,
    [form, pendingImages.length]
  );

  function patch(update: Partial<ListingFormState>) {
    setForm((f) => ({ ...f, ...update }));
    setFieldErrors((prev) => {
      if (prev.length === 0) return prev;
      const next = { ...form, ...update };
      return validateDetails(next, hasCascade, { hasMods, hasMarkets }).filter((key) =>
        prev.includes(key)
      );
    });
  }

  function handlePublishClick() {
    setSubmitError('');
    const detailErrors = validateDetails(form, hasCascade, { hasMods, hasMarkets });
    const photoErrors = validateStep3(form, pendingImages.length);
    const allErrors = [...detailErrors, ...photoErrors];

    if (allErrors.length) {
      setFieldErrors(allErrors);
      setValidationAttempt((n) => n + 1);
      const contactError = allErrors.some((e) => e.startsWith('contact'));
      window.requestAnimationFrame(() => {
        window.setTimeout(() => {
          const targetId = contactError
            ? 'listing-section-contact'
            : photoErrors.length && detailErrors.length === 0
              ? 'listing-section-photos'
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
      let imageUrls = form.imageUrls.filter((u) => !u.startsWith('blob:'));
      let videoUrl = form.videoUrl.startsWith('blob:') ? '' : form.videoUrl;

      if (pendingImages.length > 0 || pendingVideo) {
        const uploaded = await uploadPendingMedia(pendingImages, pendingVideo);
        imageUrls = [...imageUrls, ...uploaded.imageUrls];
        if (uploaded.videoUrl) videoUrl = uploaded.videoUrl;
      }

      if (imageUrls.length === 0) {
        setFieldErrors(['photos']);
        setValidationAttempt((n) => n + 1);
        setSubmitError(t('listing.validation.photos'));
        setSubmitStatus(AsyncStatus.ERROR);
        document.getElementById('listing-section-photos')?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        return;
      }

      const created = await dashboardApi.createListing(
        formToRequest({ ...form, imageUrls, videoUrl })
      );
      setSubmitStatus(AsyncStatus.SUCCESS);
      setShowOtpGate(false);

      const role = authRole ?? user?.role;
      const destination =
        successPath ?? (role === 'DEALER' || role === 'ADMIN' ? '/dashboard/listings' : '/account');
      // Listing is created as pending; approve/reject arrives later via notifications
      setResultDestination(destination);
      setSubmitResult(created);
    } catch (err: unknown) {
      setSubmitError(getApiErrorMessage(err, t('common.error'), t));
      setSubmitStatus(AsyncStatus.ERROR);
    }
  }

  async function handleOtpVerified(response: AuthResponse) {
    login(response);
    await publishListing(response.role);
  }

  return (
    <>
      <div className={cn('mx-auto w-full space-y-8', wideMediaStep ? 'max-w-5xl' : 'max-w-4xl')}>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('nav.post')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('listing.create.subtitle')}</p>
        </div>

        <ListingDetailsForm
          form={form}
          errors={fieldErrors}
          validationAttempt={validationAttempt}
          onChange={patch}
        />

        {colorSelected && (
          <div
            id="listing-section-photos"
            className="scroll-mt-24 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6"
          >
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t('listing.create.step.media')}
            </h2>
            {fieldErrors.includes('photos') && (
              <Alert variant="error" className="mb-4">
                {t('listing.validation.photos')}
              </Alert>
            )}
            <Step3Media
              form={form}
              errors={fieldErrors}
              onChange={patch}
              pendingImages={pendingImages}
              pendingVideo={pendingVideo}
              onPendingImagesChange={(files) => {
                setPendingImages(files);
                if (files.length > 0) {
                  setFieldErrors((prev) => prev.filter((e) => e !== 'photos'));
                }
              }}
              onPendingVideoChange={setPendingVideo}
            />
          </div>
        )}

        {colorSelected && (
          <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('car.description')}</h2>
            <RichTextEditor
              placeholder={t('car.description.placeholder')}
              value={form.description}
              onChange={(description) => patch({ description })}
              labels={getRichTextEditorLabels(t)}
              minHeight={140}
            />
          </div>
        )}

        {colorSelected && (
          <div
            id="listing-section-contact"
            className="scroll-mt-24 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6"
          >
            <ListingContactFields
              form={form}
              errors={fieldErrors}
              onChange={patch}
              verifiedPhone={user?.phone}
            />
          </div>
        )}

        {colorSelected && detailsReady && mediaReady && (
          <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              {t('listing.create.step.review')}
            </h2>
            <Step4Review form={form} showGuestHint={!isAuthenticated} />
          </div>
        )}

        {submitError && <Alert variant="error">{submitError}</Alert>}

        {colorSelected && (
          <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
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
                isLoading={submitStatus === AsyncStatus.LOADING}
                className="w-full sm:w-auto sm:min-w-[200px]"
              >
                {t('listing.create.publish')}
              </Button>
            </div>
          </div>
        )}
      </div>

      <PublishOtpModal
        open={showOtpGate}
        onClose={() => setShowOtpGate(false)}
        onVerified={handleOtpVerified}
        publishing={submitStatus === AsyncStatus.LOADING}
      />

      <ListingResultModal
        result={submitResult}
        onClose={() => {
          setSubmitResult(null);
          router.push(resultDestination);
        }}
      />
    </>
  );
}
