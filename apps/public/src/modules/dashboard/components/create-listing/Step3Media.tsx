'use client';

import { useMemo } from 'react';
import { Alert } from '@/design-system';
import { ListingMediaGallery } from '@cars/ui/listing-media';
import {
  LISTING_MEDIA,
  listingImageErrorKey,
  listingVideoErrorKey,
  validateListingImageFile,
  validateListingVideoFile,
  type ListingImageErrorKey,
  type ListingVideoErrorKey,
} from '@cars/shared/media';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useMediaUpload } from '@/shared/hooks/useMediaUpload';
import type { ListingFormState } from './listingFormSchema';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
  pendingImages: File[];
  pendingVideo: File | null;
  onPendingImagesChange: (files: File[]) => void;
  onPendingVideoChange: (file: File | null) => void;
}

function isBlobUrl(url: string) {
  return url.startsWith('blob:');
}

export function Step3Media({
  form,
  errors,
  onChange,
  pendingImages,
  pendingVideo: _pendingVideo,
  onPendingImagesChange,
  onPendingVideoChange,
}: Props) {
  const { t } = useI18n();
  const { isAuthenticated } = useAuth();
  const { uploading, progress, error, uploadImages, uploadVideo, clearError, setError } = useMediaUpload(
    (err) => getApiErrorMessage(err, t('listing.media.uploadFailed'), t),
  );

  const labels = useMemo(
    () => ({
      photos: t('listing.media.photos'),
      photoCount: (count: number, max: number) =>
        t('listing.media.photoCount', { count: String(count), max: String(max) }),
      video: t('listing.media.video'),
      videoHint: t('listing.media.videoHint'),
      videoUploaded: t('listing.media.videoUploaded'),
      uploadPhotos: t('listing.media.uploadPhotos'),
      uploadVideo: t('listing.media.uploadVideo'),
      formats: t('listing.media.formats'),
      videoFormats: t('listing.media.videoFormats'),
      primaryBadge: t('listing.media.primaryBadge'),
      primaryHint: t('listing.media.primaryHint'),
      reorderHint: t('listing.media.reorderHint'),
      addMore: t('listing.media.addMore'),
      setPrimary: t('listing.media.setPrimary'),
      remove: t('listing.media.remove'),
      noPhotos: t('listing.media.noPhotos'),
      noVideo: t('listing.media.noVideo'),
      maxPhotos: t('listing.media.maxPhotos'),
      uploading: t('listing.media.uploading'),
      previewPhoto: t('listing.media.previewPhoto'),
      previewVideo: t('listing.media.previewVideo'),
      photoAngles: [
        { id: 'front', label: t('listing.media.angle.front'), required: true },
        { id: 'rear', label: t('listing.media.angle.rear'), required: true },
        { id: 'interior', label: t('listing.media.angle.interior'), required: true },
      ],
      photoSlots: {
        photosTitle: t('listing.media.photosTitle'),
        prohibitedLabel: t('listing.media.prohibitedLabel'),
        prohibitedText: t('listing.media.prohibitedText'),
        addPhoto: t('listing.media.addPhoto'),
        photoLimits: (min: number, max: number) =>
          t('listing.media.photoLimits', { min: String(min), max: String(max) }),
        primaryBadge: t('listing.media.primaryBadge'),
        remove: t('listing.media.remove'),
        openFullscreen: t('listing.gallery.openFullscreen'),
      },
      videoSlot: {
        videoTitle: t('listing.media.video'),
        videoOptional: t('listing.media.guide.videoOptional'),
        videoProhibited: t('listing.media.videoProhibited'),
        addVideo: t('listing.media.addVideo'),
        videoLimits: t('listing.media.videoLimits'),
        videoUploaded: t('listing.media.videoUploaded'),
        remove: t('listing.media.remove'),
        openFullscreen: t('listing.gallery.openFullscreen'),
      },
      lightbox: {
        openFullscreen: t('listing.gallery.openFullscreen'),
        close: t('listing.gallery.close'),
        previous: t('common.previous'),
        next: t('common.next'),
        photoOf: (current: number, total: number) =>
          t('listing.gallery.photoOf', {
            current: String(current),
            total: String(total),
          }),
      },
    }),
    [t],
  );

  async function handleUploadImages(files: FileList | File[]) {
    clearError();

    if (isAuthenticated) {
      const uploaded = await uploadImages(files, form.imageUrls.length);
      if (uploaded?.length) {
        onChange({ imageUrls: [...form.imageUrls, ...uploaded] });
      }
      return;
    }

    const list = Array.from(files);
    if (form.imageUrls.length + list.length > LISTING_MEDIA.maxImages) {
      setError('listing.media.maxPhotos');
      return;
    }

    const valid: File[] = [];
    for (const file of list) {
      const check = await validateListingImageFile(file);
      if (!check.ok) {
        setError(listingImageErrorKey(check.error ?? 'type'));
        return;
      }
      valid.push(file);
    }

    const previews = valid.map((f) => URL.createObjectURL(f));
    onPendingImagesChange([...pendingImages, ...valid]);
    onChange({ imageUrls: [...form.imageUrls, ...previews] });
  }

  async function handleUploadVideo(file: File) {
    clearError();

    if (isAuthenticated) {
      const url = await uploadVideo(file);
      if (url) onChange({ videoUrl: url });
      return;
    }

    const check = await validateListingVideoFile(file);
    if (!check.ok) {
      setError(listingVideoErrorKey(check.error ?? 'type'));
      return;
    }

    if (form.videoUrl && isBlobUrl(form.videoUrl)) {
      URL.revokeObjectURL(form.videoUrl);
    }
    onPendingVideoChange(file);
    onChange({ videoUrl: URL.createObjectURL(file) });
  }

  function handleGalleryChange(patch: { imageUrls?: string[]; videoUrl?: string }) {
    if (patch.imageUrls) {
      const removed = form.imageUrls.filter((url) => !patch.imageUrls!.includes(url));
      removed.forEach((url) => {
        if (isBlobUrl(url)) URL.revokeObjectURL(url);
      });

      if (!isAuthenticated && pendingImages.length > 0) {
        const reordered = patch.imageUrls
          .map((url) => {
            const idx = form.imageUrls.indexOf(url);
            return idx >= 0 ? pendingImages[idx] : undefined;
          })
          .filter((f): f is File => !!f);
        onPendingImagesChange(reordered);
      }

      onChange({ imageUrls: patch.imageUrls });
    }

    if (patch.videoUrl === '') {
      if (form.videoUrl && isBlobUrl(form.videoUrl)) {
        URL.revokeObjectURL(form.videoUrl);
      }
      onPendingVideoChange(null);
      onChange({ videoUrl: '' });
    }
  }

  const uploadError = error
    ? (error.startsWith('listing.') ? t(error as ListingImageErrorKey | ListingVideoErrorKey | 'listing.media.maxPhotos' | 'listing.media.uploadFailed') : error)
    : '';

  return (
    <div className="space-y-4">
      <ListingMediaGallery
        imageUrls={form.imageUrls}
        videoUrl={form.videoUrl}
        maxImages={LISTING_MEDIA.maxImages}
        minImages={LISTING_MEDIA.minImages}
        uploading={uploading}
        uploadProgress={progress ? `${t('listing.media.uploading')} (${progress})` : undefined}
        error={uploadError}
        labels={labels}
        onChange={handleGalleryChange}
        onUploadImages={handleUploadImages}
        onUploadVideo={handleUploadVideo}
      />

      {form.imageUrls.length < LISTING_MEDIA.minImages && (
        <Alert variant="warning">{t('listing.media.minPhotosWarning')}</Alert>
      )}

      {errors.includes('photos') && (
        <Alert variant="error">{t('listing.validation.photos')}</Alert>
      )}
    </div>
  );
}
