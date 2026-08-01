'use client';

import { useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Alert, cn } from '@/design-system';
import { CheckIcon } from '@cars/ui/icons';
import { ListingMediaGallery } from '@cars/ui/listing-media';
import {
  LISTING_MEDIA,
  cropImageFileToAspectRatio,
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
import { uploadFileViaPresign, useMediaUpload } from '@/shared/hooks/useMediaUpload';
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

/** Cosmetic: keep tile spinner visible long enough to read as “processing”. */
const MIN_TILE_LOADER_MS = 550;

/** Matches CarCard's `aspect-[3/2]` thumbnail box — every uploaded photo is silently
 * center-cropped to this shape so the card never has to guess how to fit a mismatched photo. */
const CARD_ASPECT_RATIO = 3 / 2;

function waitAtLeast(startedAt: number, minMs: number) {
  const left = minMs - (Date.now() - startedAt);
  if (left <= 0) return Promise.resolve();
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, left);
  });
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
  const [uploadingUrls, setUploadingUrls] = useState<string[]>([]);
  const imageUrlsRef = useRef(form.imageUrls);
  imageUrlsRef.current = form.imageUrls;

  const { uploading, progress, error, uploadVideo, clearError, setError } = useMediaUpload(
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
        setPrimary: t('listing.media.setPrimary'),
        remove: t('listing.media.remove'),
        openFullscreen: t('listing.gallery.openFullscreen'),
        dragToReorder: t('listing.media.dragToReorder'),
        uploading: t('listing.media.uploading'),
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

  function removeBlobFromForm(blob: string) {
    const next = imageUrlsRef.current.filter((u) => u !== blob);
    imageUrlsRef.current = next;
    onChange({ imageUrls: next });
    URL.revokeObjectURL(blob);
    setUploadingUrls((prev) => prev.filter((u) => u !== blob));
  }

  function clearTileLoader(url: string) {
    setUploadingUrls((prev) => prev.filter((u) => u !== url));
  }

  async function handleUploadImages(files: FileList | File[]) {
    clearError();
    const list = Array.from(files);
    if (imageUrlsRef.current.length + list.length > LISTING_MEDIA.maxImages) {
      setError('listing.media.maxPhotos');
      return;
    }

    // Paint preview + spinner immediately (before validation/upload work).
    const prepared = list.map((file) => ({ file, blob: URL.createObjectURL(file) }));
    const blobs = prepared.map((p) => p.blob);
    const nextUrls = [...imageUrlsRef.current, ...blobs];
    imageUrlsRef.current = nextUrls;
    flushSync(() => {
      onChange({ imageUrls: nextUrls });
      setUploadingUrls((prev) => [...prev, ...blobs]);
    });

    const acceptedGuestFiles: File[] = [];

    for (const { file, blob } of prepared) {
      const startedAt = Date.now();
      const check = await validateListingImageFile(file);
      if (!check.ok) {
        removeBlobFromForm(blob);
        setError(listingImageErrorKey(check.error ?? 'type'));
        continue;
      }

      // Silent auto-crop to the card's aspect ratio — runs after validation (which must see
      // the original dimensions), before anything gets previewed or uploaded. Swap the preview
      // blob too, so what the user sees during the spinner already matches the final framing.
      const croppedFile = await cropImageFileToAspectRatio(file, CARD_ASPECT_RATIO);
      let activeBlob = blob;
      if (croppedFile !== file) {
        const croppedBlob = URL.createObjectURL(croppedFile);
        const swapped = imageUrlsRef.current.map((u) => (u === blob ? croppedBlob : u));
        imageUrlsRef.current = swapped;
        flushSync(() => {
          onChange({ imageUrls: swapped });
          setUploadingUrls((prev) => prev.map((u) => (u === blob ? croppedBlob : u)));
        });
        URL.revokeObjectURL(blob);
        activeBlob = croppedBlob;
      }

      if (!isAuthenticated) {
        acceptedGuestFiles.push(croppedFile);
        await waitAtLeast(startedAt, MIN_TILE_LOADER_MS);
        clearTileLoader(activeBlob);
        continue;
      }

      try {
        const remote = await uploadFileViaPresign(croppedFile, 'IMAGE');
        const replaced = imageUrlsRef.current.map((u) => (u === activeBlob ? remote : u));
        imageUrlsRef.current = replaced;
        // Keep spinner on the same tile after blob → remote swap.
        flushSync(() => {
          onChange({ imageUrls: replaced });
          setUploadingUrls((prev) => prev.map((u) => (u === activeBlob ? remote : u)));
        });
        URL.revokeObjectURL(activeBlob);
        await waitAtLeast(startedAt, MIN_TILE_LOADER_MS);
        clearTileLoader(remote);
      } catch (err: unknown) {
        removeBlobFromForm(activeBlob);
        setError(getApiErrorMessage(err, t('listing.media.uploadFailed'), t));
      }
    }

    if (!isAuthenticated && acceptedGuestFiles.length > 0) {
      onPendingImagesChange([...pendingImages, ...acceptedGuestFiles]);
    }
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

      imageUrlsRef.current = patch.imageUrls;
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
    ? (error.startsWith('listing.')
        ? t(
            error as
              | ListingImageErrorKey
              | ListingVideoErrorKey
              | 'listing.media.maxPhotos'
              | 'listing.media.uploadFailed',
          )
        : error)
    : '';

  const angleChecklist = useMemo(
    () => [
      { id: 'front', label: t('listing.media.angle.front') },
      { id: 'rear', label: t('listing.media.angle.rear') },
      { id: 'interior', label: t('listing.media.angle.interior') },
    ],
    [t],
  );
  const filledAngles = Math.min(form.imageUrls.length, angleChecklist.length);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-gray-100 bg-gray-50/80 px-3 py-3">
        <p className="mb-2 text-xs font-medium text-gray-600">
          {t('listing.create.mediaChecklist.title', {
            count: String(filledAngles),
            total: String(angleChecklist.length),
          })}
        </p>
        <ul className="flex flex-wrap gap-2">
          {angleChecklist.map((angle, index) => {
            const done = form.imageUrls.length > index;
            return (
              <li
                key={angle.id}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                  done ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-gray-500 ring-1 ring-gray-200',
                )}
              >
                <span
                  className={cn(
                    'flex h-4 w-4 items-center justify-center rounded-full',
                    done ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-500',
                  )}
                >
                  {done ? <CheckIcon size={10} /> : <span className="text-[9px]">{index + 1}</span>}
                </span>
                {angle.label}
              </li>
            );
          })}
        </ul>
      </div>

      <ListingMediaGallery
        imageUrls={form.imageUrls}
        videoUrl={form.videoUrl}
        maxImages={LISTING_MEDIA.maxImages}
        minImages={LISTING_MEDIA.minImages}
        uploading={uploading || uploadingUrls.length > 0}
        uploadingUrls={uploadingUrls}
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
