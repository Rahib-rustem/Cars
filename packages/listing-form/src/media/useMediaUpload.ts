'use client';

import { useCallback, useState } from 'react';
import {
  LISTING_MEDIA,
  listingImageErrorKey,
  listingVideoErrorKey,
  validateListingImageFile,
  validateListingVideoFile,
} from '@cars/shared/media';
import type { MediaApi, VideoTrimRange } from '../api/mediaApi';

/**
 * Upload state for the listing media step: validates each file, uploads photos one by one and a
 * video (asking for a trim when it is too long), and exposes progress and an error key. Moved
 * unchanged from apps/public/src/shared/hooks/useMediaUpload.ts (2026-11-25); the media calls
 * are now passed in instead of imported.
 *
 * @param media - The media calls for the app's client (`mediaApiFor(http)`).
 * @param resolveError - Turns an upload failure into the message to keep in `error`; without it
 *   the error is the key `listing.media.uploadFailed`.
 * @returns `uploading`, `progress` (`"2/5"`), `error`, `uploadImages`, `uploadVideo`,
 *   `clearError`, `setError`.
 *
 * @example
 * const { uploadImages, error } = useMediaUploadWith(mediaApiFor(http), (e) => resolveMediaUploadErrorMessage(e, fallback, t));
 * const urls = await uploadImages(fileList, form.images.length); // null on failure
 */
export function useMediaUploadWith(media: MediaApi, resolveError?: (err: unknown) => string) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const { uploadListingPhoto, uploadFileViaPresign } = media;

  const uploadImages = useCallback(async (files: FileList | File[], currentCount: number) => {
    const list = Array.from(files);
    if (currentCount + list.length > LISTING_MEDIA.maxImages) {
      setError('listing.media.maxPhotos');
      return null;
    }

    setUploading(true);
    setError('');
    const uploaded: string[] = [];

    try {
      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        const check = await validateListingImageFile(file);
        if (!check.ok) {
          setError(listingImageErrorKey(check.error ?? 'type'));
          break;
        }
        setProgress(`${i + 1}/${list.length}`);
        uploaded.push(await uploadListingPhoto(file));
      }
      return uploaded;
    } catch (err: unknown) {
      setError(resolveError?.(err) ?? 'listing.media.uploadFailed');
      return null;
    } finally {
      setUploading(false);
      setProgress('');
    }
  }, [resolveError, uploadListingPhoto]);

  /**
   * @param trim Pass once the user has confirmed a range in the trim UI — skips re-probing the
   * duration (already known) and uploads straight away. Omit on the first call for any file:
   * if the video turns out to be longer than LISTING_MEDIA.maxVideoSeconds (but still
   * trim-eligible), this returns `{ needsTrim: true, durationSeconds }` instead of uploading —
   * the caller opens the trim UI and calls uploadVideo again with the chosen range.
   */
  const uploadVideo = useCallback(async (
    file: File,
    trim?: VideoTrimRange,
    draftId?: string,
  ): Promise<{ url: string } | { needsTrim: true; durationSeconds: number } | null> => {
    if (!trim) {
      const check = await validateListingVideoFile(file);
      if (check.error === 'needsTrim') {
        return { needsTrim: true, durationSeconds: check.durationSeconds ?? LISTING_MEDIA.maxVideoSeconds };
      }
      if (!check.ok) {
        setError(listingVideoErrorKey(check.error ?? 'type'));
        return null;
      }
    }

    setUploading(true);
    setError('');
    try {
      setProgress('1/1');
      const url = await uploadFileViaPresign(file, 'VIDEO', trim, draftId);
      return { url };
    } catch (err: unknown) {
      setError(resolveError?.(err) ?? 'listing.media.uploadFailed');
      return null;
    } finally {
      setUploading(false);
      setProgress('');
    }
  }, [resolveError, uploadFileViaPresign]);

  const clearError = useCallback(() => setError(''), []);

  return { uploading, progress, error, uploadImages, uploadVideo, clearError, setError };
}
