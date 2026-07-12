'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Alert } from '@/design-system';
import { useToast } from '@cars/ui/overlays';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { cn } from '@/design-system';
import { AsyncStatus, CreateListingStep, type AuthResponse } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import { dashboardApi } from '../services/dashboardApi';
import {
  EMPTY_FORM,
  formToRequest,
  validateStep1,
  validateStep2,
  validateStep3,
  type ListingFormState,
} from '../components/create-listing/listingFormSchema';
import { VehicleProgressiveFlow } from '../components/create-listing/VehicleProgressiveFlow';
import { useVehicleCascadeProfile } from '../components/create-listing/useVehicleCascadeProfile';
import { SpecsProgressiveFlow } from '../components/create-listing/SpecsProgressiveFlow';
import { Step3Media } from '../components/create-listing/Step3Media';
import { Step4Review } from '../components/create-listing/Step4Review';
import { PublishOtpModal } from '../components/create-listing/PublishOtpModal';
import { uploadPendingMedia } from '@/shared/hooks/useMediaUpload';

const STEP_LABELS = [
  { step: CreateListingStep.VEHICLE, labelKey: 'listing.create.step.vehicle' as const },
  { step: CreateListingStep.SPECS, labelKey: 'listing.create.step.specs' as const },
  { step: CreateListingStep.MEDIA, labelKey: 'listing.create.step.media' as const },
  { step: CreateListingStep.REVIEW, labelKey: 'listing.create.step.review' as const },
];

interface CreateListingViewProps {
  successPath?: string;
  wideMediaStep?: boolean;
}

export function CreateListingView({ successPath, wideMediaStep = false }: CreateListingViewProps) {
  const router = useRouter();
  const { t } = useI18n();
  const toast = useToast();
  const { user, login, isAuthenticated } = useAuth();

  const [currentStep, setCurrentStep] = useState<CreateListingStep>(CreateListingStep.VEHICLE);
  const [form, setForm] = useState<ListingFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const [submitStatus, setSubmitStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [submitError, setSubmitError] = useState('');
  const [showOtpGate, setShowOtpGate] = useState(false);
  const [pendingImages, setPendingImages] = useState<File[]>([]);
  const [pendingVideo, setPendingVideo] = useState<File | null>(null);

  const isWideStep = wideMediaStep && currentStep === CreateListingStep.MEDIA;
  const { profile } = useVehicleCascadeProfile(form);
  const hasCascade = Boolean(profile?.generations && profile.generations.length > 0);

  function patch(update: Partial<ListingFormState>) {
    setForm((f) => ({ ...f, ...update }));
  }

  function goNext() {
    const errors =
      currentStep === CreateListingStep.VEHICLE
        ? validateStep1(form, hasCascade)
        : currentStep === CreateListingStep.SPECS
          ? validateStep2(form, hasCascade)
          : currentStep === CreateListingStep.MEDIA
            ? validateStep3(form)
            : [];
    if (errors.length) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors([]);
    setCurrentStep((s) => (s + 1) as CreateListingStep);
  }

  function goBack() {
    setFieldErrors([]);
    setCurrentStep((s) => (s - 1) as CreateListingStep);
  }

  function handlePublishClick() {
    setSubmitError('');
    const photoErrors = validateStep3(form);
    if (photoErrors.length) {
      setSubmitError(t('listing.media.minPhotosWarning'));
      return;
    }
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
        setSubmitError(t('listing.media.minPhotosWarning'));
        setSubmitStatus(AsyncStatus.ERROR);
        return;
      }

      await dashboardApi.createListing(formToRequest({ ...form, imageUrls, videoUrl }));
      toast.success(t('toast.listing.created'));
      setSubmitStatus(AsyncStatus.SUCCESS);
      setShowOtpGate(false);

      const role = authRole ?? user?.role;
      const destination =
        successPath ??
        (role === 'DEALER' || role === 'ADMIN' ? '/dashboard/listings' : '/account');
      router.push(destination);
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
      <div className={cn('mx-auto space-y-8', isWideStep ? 'max-w-4xl' : 'max-w-2xl')}>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('nav.post')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('listing.create.subtitle')}</p>
        </div>

        <div className="flex items-center gap-0 rounded-2xl border-2 border-gray-200 bg-gradient-to-b from-white to-gray-50/80 p-5 shadow-md">
          {STEP_LABELS.map(({ step, labelKey }, idx) => {
            const done = currentStep > step;
            const active = currentStep === step;
            return (
              <div key={step} className="flex flex-1 items-center">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold transition-all duration-300',
                      done
                        ? 'bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-md'
                        : active
                          ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-500 shadow-glow'
                          : 'bg-gray-100 text-gray-400',
                    )}
                  >
                    {done ? '✓' : step}
                  </div>
                  <span
                    className={cn(
                      'hidden text-xs sm:block',
                      active ? 'font-bold text-primary-700' : done ? 'font-medium text-gray-600' : 'text-gray-400',
                    )}
                  >
                    {t(labelKey)}
                  </span>
                </div>
                {idx < STEP_LABELS.length - 1 && (
                  <div className={cn(
                    'mx-2 h-1 flex-1 rounded-full transition-colors duration-300',
                    done ? 'bg-gradient-to-r from-primary-500 to-primary-600' : 'bg-gray-200',
                  )} />
                )}
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          {currentStep === CreateListingStep.VEHICLE && (
            <VehicleProgressiveFlow form={form} errors={fieldErrors} onChange={patch} />
          )}
          {currentStep === CreateListingStep.SPECS && (
            <SpecsProgressiveFlow form={form} errors={fieldErrors} onChange={patch} />
          )}
          {currentStep === CreateListingStep.MEDIA && (
            <Step3Media
              form={form}
              errors={fieldErrors}
              onChange={patch}
              pendingImages={pendingImages}
              pendingVideo={pendingVideo}
              onPendingImagesChange={setPendingImages}
              onPendingVideoChange={setPendingVideo}
            />
          )}
          {currentStep === CreateListingStep.REVIEW && (
            <Step4Review form={form} showGuestHint={!isAuthenticated} />
          )}
        </div>

        {submitError && <Alert variant="error">{submitError}</Alert>}

        <div className="flex justify-between gap-4">
          <Button
            variant="secondary"
            onClick={goBack}
            disabled={currentStep === CreateListingStep.VEHICLE || submitStatus === AsyncStatus.LOADING}
          >
            {t('action.back')}
          </Button>

          {currentStep < CreateListingStep.REVIEW ? (
            <Button onClick={goNext}>{t('action.next')} →</Button>
          ) : (
            <Button onClick={handlePublishClick} isLoading={submitStatus === AsyncStatus.LOADING}>
              {t('listing.create.publish')}
            </Button>
          )}
        </div>
      </div>

      <PublishOtpModal
        open={showOtpGate}
        onClose={() => setShowOtpGate(false)}
        onVerified={handleOtpVerified}
        publishing={submitStatus === AsyncStatus.LOADING}
      />
    </>
  );
}
