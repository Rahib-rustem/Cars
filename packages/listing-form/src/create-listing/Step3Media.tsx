'use client';

import { useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Alert, cn } from '@cars/ui';
import { CheckIcon } from '@cars/ui/icons';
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
import { useListingFormI18n } from '../env/ListingFormEnv';
import { resolveMediaUploadErrorMessage } from '../api/mediaApi';
import { useMediaApi, useMediaUpload } from './listingFormApis';
import { fileContentHash, hasHashCollision } from '@cars/shared/media';
import { VideoTrimModal } from './VideoTrimModal';
import type { ListingFormState } from './listingFormSchema';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
  /** Lazily mints (once, cached by the caller) the draftId that scopes a not-yet-signed-in
   * guest's uploads before the publish-time OTP step — resolves to undefined once signed in
   * (uploads are userId-scoped then, no draft needed). Every upload in this component goes
   * through the exact same presign/confirm call either way; this is the only thing that
   * differs by auth state. */
  ensureDraftId: () => Promise<string | undefined>;
}

function isBlobUrl(url: string) {
  return url.startsWith('blob:');
}

/** Cosmetic: keep tile spinner visible long enough to read as “processing”. */
const MIN_TILE_LOADER_MS = 550;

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
  ensureDraftId,
}: Props) {
  const { t } = useListingFormI18n();
  const { uploadListingPhoto, discardUpload } = useMediaApi();
  const minImages = form.availableByOrder ? LISTING_MEDIA.minImagesByOrder : LISTING_MEDIA.minImages;
  const [uploadingUrls, setUploadingUrls] = useState<string[]>([]);
  // Set when a picked video is over 90s and needs the user to choose a window before upload.
  const [trimCandidate, setTrimCandidate] = useState<{ file: File; durationSeconds: number } | null>(null);
  const imageUrlsRef = useRef(form.imageUrls);
  imageUrlsRef.current = form.imageUrls;
  // Content hashes of whatever's currently in imageUrlsRef, keyed by that
  // same url (blob while it's still uploading, swapped to the remote URL
  // once it lands) — mirrors BusinessApplicationView/SalonVerificationView's
  // logo/cover dedup, generalised to a flat list of equivalent photos
  // instead of a fixed logo+covers shape. A remote URL differs per upload
  // even for identical bytes, so the same photo picked twice (or re-picked
  // after being removed and re-added under a new blob) has to be caught by
  // hashing the file itself, before it ever uploads.
  const imageHashesRef = useRef<Map<string, string>>(new Map());
  // Uploads made on this visit of the form (never a listing's existing media) — removing one deletes
  // it on the server at once instead of leaving it for the nightly orphan sweep.
  const sessionUploadsRef = useRef<Set<string>>(new Set());
  const draftIdRef = useRef<string | undefined>(undefined);

  const { uploading, progress, error, uploadVideo, clearError, setError } = useMediaUpload(
    (err) => resolveMediaUploadErrorMessage(err, t('listing.media.uploadFailed'), t),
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
        play: t('listing.media.trim.play'),
        pause: t('listing.media.trim.pause'),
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
    imageHashesRef.current.delete(blob);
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

    let draftId: string | undefined;
    try {
      draftId = await ensureDraftId();
      draftIdRef.current = draftId;
    } catch (err: unknown) {
      blobs.forEach((blob) => removeBlobFromForm(blob));
      setError(resolveMediaUploadErrorMessage(err, t('listing.media.uploadFailed'), t));
      return;
    }

    for (const { file, blob } of prepared) {
      const startedAt = Date.now();
      // The photo goes to the server as it is — nothing is resized here; the server normalises it.
      // This only answers at once, before a byte is sent (the server checks the same): size and type
      // first without decoding (a huge pick never freezes the page), then one decode for pixels.
      const check = await validateListingImageFile(file);
      if (!check.ok) {
        removeBlobFromForm(blob);
        setError(listingImageErrorKey(check.error ?? 'type'));
        continue;
      }

      // Caught on the file's own bytes, before it ever uploads — the
      // remote URL two uploads of the same photo get back differ, so
      // comparing URLs afterward wouldn't catch this. Reserved under this
      // file's own blob immediately (not just after a successful upload)
      // so two identical files picked in the very same batch also collide
      // against each other, not just against photos already on the form.
      const hash = await fileContentHash(file);
      if (hasHashCollision(hash, imageHashesRef.current.values())) {
        removeBlobFromForm(blob);
        setError(t('listing.media.imageDuplicate'));
        continue;
      }
      imageHashesRef.current.set(blob, hash);

      try {
        const remote = await uploadListingPhoto(file, draftId);
        sessionUploadsRef.current.add(remote);
        const replaced = imageUrlsRef.current.map((u) => (u === blob ? remote : u));
        imageUrlsRef.current = replaced;
        imageHashesRef.current.delete(blob);
        imageHashesRef.current.set(remote, hash);
        // Keep spinner on the same tile after blob → remote swap.
        flushSync(() => {
          onChange({ imageUrls: replaced });
          setUploadingUrls((prev) => prev.map((u) => (u === blob ? remote : u)));
        });
        URL.revokeObjectURL(blob);
        await waitAtLeast(startedAt, MIN_TILE_LOADER_MS);
        clearTileLoader(remote);
      } catch (err: unknown) {
        removeBlobFromForm(blob);
        setError(resolveMediaUploadErrorMessage(err, t('listing.media.uploadFailed'), t));
      }
    }
  }

  // Always offers the trim UI on a valid pick, not only when the source is over the limit —
  // the user may want to cut the start/end of a perfectly in-range video too, same as any real
  // video editor lets you trim a clip that already fits. Only a hard rejection (wrong type,
  // empty, or outside the absolute [min, maxRawVideoSecondsBeforeTrim] window — not just
  // "needsTrim") skips the modal and surfaces an error directly.
  async function handleUploadVideo(file: File) {
    clearError();
    const check = await validateListingVideoFile(file);
    if (!check.ok && check.error !== 'needsTrim') {
      setError(listingVideoErrorKey(check.error ?? 'type'));
      return;
    }
    setTrimCandidate({ file, durationSeconds: check.durationSeconds ?? LISTING_MEDIA.maxVideoSeconds });
  }

  // Stays async and THROWS on failure (rather than swallowing it) on purpose — VideoTrimModal
  // awaits this, keeping itself open with a processing/retry state for exactly as long as the
  // real upload+trim takes, instead of closing immediately and leaving the gallery showing the
  // untrimmed original for however long that takes (the bug a real user hit and reported).
  async function handleTrimConfirm(trimStartSeconds: number, trimEndSeconds: number) {
    if (!trimCandidate) return;
    const { file, durationSeconds } = trimCandidate;
    const draftId = await ensureDraftId();
    draftIdRef.current = draftId;
    // The modal now always opens, even for a video that already fits — most pickers confirm
    // without touching the handles. Only send trim params (and make the server actually cut +
    // re-encode) when the user picked a real sub-range; a confirmed full range uploads the
    // source as-is, same as before this modal opened unconditionally. The modal's own handle
    // clamping never allows a selection longer than maxVideoSeconds, so a "full range" selection
    // can only happen when durationSeconds was already within the limit — this can never come
    // back as needsTrim from uploadVideo's own re-validation below.
    const isFullRange = trimStartSeconds <= 0.05 && trimEndSeconds >= durationSeconds - 0.05;
    const trim = isFullRange ? undefined : { trimStartSeconds, trimEndSeconds };
    const result = await uploadVideo(file, trim, draftId);
    if (!result || !('url' in result)) {
      throw new Error('video trim/upload failed');
    }
    sessionUploadsRef.current.add(result.url);
    // a video picked over this visit's earlier one replaces it — the earlier file is no longer used
    if (form.videoUrl && form.videoUrl !== result.url) discardIfThisVisit(form.videoUrl);
    onChange({ videoUrl: result.url });
    setTrimCandidate(null);
  }

  function handleGalleryChange(patch: { imageUrls?: string[]; videoUrl?: string }) {
    if (patch.imageUrls) {
      const removed = form.imageUrls.filter((url) => !patch.imageUrls!.includes(url));
      removed.forEach((url) => {
        if (isBlobUrl(url)) URL.revokeObjectURL(url);
        // Un-reserve its hash too — removing a photo (via the gallery's own
        // delete action, not an upload failure) must let the same photo be
        // re-added afterward instead of permanently reading as a duplicate.
        imageHashesRef.current.delete(url);
        discardIfThisVisit(url);
      });

      imageUrlsRef.current = patch.imageUrls;
      onChange({ imageUrls: patch.imageUrls });
    }

    if (patch.videoUrl === '') {
      if (form.videoUrl) discardIfThisVisit(form.videoUrl);
      onChange({ videoUrl: '' });
    }
  }

  function discardIfThisVisit(url: string) {
    if (!sessionUploadsRef.current.delete(url)) return;
    void discardUpload(url, draftIdRef.current);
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
        minImages={minImages}
        uploading={uploading || uploadingUrls.length > 0}
        uploadingUrls={uploadingUrls}
        uploadProgress={progress ? `${t('listing.media.uploading')} (${progress})` : undefined}
        error={uploadError}
        labels={labels}
        onChange={handleGalleryChange}
        onUploadImages={handleUploadImages}
        onUploadVideo={handleUploadVideo}
      />

      {form.imageUrls.length < minImages && !errors.includes('photos') && (
        <Alert variant="warning">
          {t(form.availableByOrder ? 'listing.media.minPhotosWarningByOrder' : 'listing.media.minPhotosWarning')}
        </Alert>
      )}

      {errors.includes('photos') && (
        <Alert variant="error">
          {t(form.availableByOrder ? 'listing.validation.photosByOrder' : 'listing.validation.photos')}
        </Alert>
      )}

      {trimCandidate && (
        <VideoTrimModal
          file={trimCandidate.file}
          durationSeconds={trimCandidate.durationSeconds}
          onConfirm={handleTrimConfirm}
          onCancel={() => setTrimCandidate(null)}
        />
      )}
    </div>
  );
}
