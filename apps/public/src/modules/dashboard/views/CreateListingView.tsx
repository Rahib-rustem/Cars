'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Alert } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { cn } from '@/design-system';
import { AsyncStatus, type AuthResponse } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import { dashboardApi } from '../services/dashboardApi';
import {
  EMPTY_FORM,
  formToRequest,
  validateDetails,
  validateStep3,
  type ListingFormState,
} from '../components/create-listing/listingFormSchema';
import { ListingDetailsForm } from '../components/create-listing/ListingDetailsForm';
import { useVehicleCascadeProfile } from '../components/create-listing/useVehicleCascadeProfile';
import { Step3Media } from '../components/create-listing/Step3Media';
import { Step4Review } from '../components/create-listing/Step4Review';
import { PublishOtpModal } from '../components/create-listing/PublishOtpModal';
import { uploadPendingMedia } from '@/shared/hooks/useMediaUpload';

interface CreateListingViewProps {
  successPath?: string;
  wideMediaStep?: boolean;
}

export function CreateListingView({ successPath, wideMediaStep = false }: CreateListingViewProps) {
  const router = useRouter();
  const { t } = useI18n();
  const { user, login, isAuthenticated } = useAuth();

  const [form, setForm] = useState<ListingFormState>(EMPTY_FORM);
  const [submitStatus, setSubmitStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [submitError, setSubmitError] = useState('');
  const [showOtpGate, setShowOtpGate] = useState(false);
  const [pendingImages, setPendingImages] = useState<File[]>([]);
  const [pendingVideo, setPendingVideo] = useState<File | null>(null);

  const { profile } = useVehicleCascadeProfile(form);
  const hasCascade = Boolean(profile?.generations && profile.generations.length > 0);

  const detailsReady = useMemo(
    () => validateDetails(form, hasCascade).length === 0,
    [form, hasCascade],
  );
  const mediaReady = useMemo(
    () => validateStep3(form).length === 0 || pendingImages.length > 0,
    [form, pendingImages.length],
  );

  function patch(update: Partial<ListingFormState>) {
    setForm((f) => ({ ...f, ...update }));
  }

  function handlePublishClick() {
    setSubmitError('');
    const detailErrors = validateDetails(form, hasCascade);
    if (detailErrors.length) {
      setSubmitError(t('common.error'));
      return;
    }
    const photoErrors = validateStep3(form);
    const hasPending = pendingImages.length > 0;
    if (photoErrors.length && !hasPending) {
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
      <div className={cn('mx-auto space-y-8', wideMediaStep && detailsReady ? 'max-w-4xl' : 'max-w-2xl')}>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('nav.post')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('listing.create.subtitle')}</p>
        </div>

        <div className="rounded-2xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <ListingDetailsForm form={form} errors={[]} onChange={patch} />
        </div>

        {detailsReady && (
          <div className="rounded-2xl border-2 border-gray-200 bg-white p-6 shadow-lg">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('listing.create.step.media')}</h2>
            <Step3Media
              form={form}
              errors={[]}
              onChange={patch}
              pendingImages={pendingImages}
              pendingVideo={pendingVideo}
              onPendingImagesChange={setPendingImages}
              onPendingVideoChange={setPendingVideo}
            />
          </div>
        )}

        {detailsReady && mediaReady && (
          <div className="rounded-2xl border-2 border-gray-200 bg-white p-6 shadow-lg">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('listing.create.step.review')}</h2>
            <Step4Review form={form} showGuestHint={!isAuthenticated} />
          </div>
        )}

        {submitError && <Alert variant="error">{submitError}</Alert>}

        {detailsReady && mediaReady && (
          <div className="flex justify-end">
            <Button
              type="button"
              onClick={handlePublishClick}
              isLoading={submitStatus === AsyncStatus.LOADING}
            >
              {t('listing.create.publish')}
            </Button>
          </div>
        )}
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
