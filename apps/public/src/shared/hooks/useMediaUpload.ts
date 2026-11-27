'use client';

import { mediaApiFor } from '@cars/listing-form/api';
import { useMediaUploadWith } from '@cars/listing-form';
import { apiClient } from '@/shared/libs/api';

/*
 * The site's media upload. The code lives in `@cars/listing-form` (shared with the admin panel,
 * docs/REUSE_MAP.md A3); this module binds it to the site's client and keeps the old import path
 * for the salon, business-application and create-listing views.
 */

export {
  MediaPutError,
  getUploadedImageDimensions,
  resolveMediaUploadErrorMessage,
  type VideoTrimRange,
} from '@cars/listing-form/api';

const media = mediaApiFor(apiClient);

export const createMediaDraft = media.createMediaDraft;
export const uploadFileViaPresign = media.uploadFileViaPresign;
export const uploadListingPhoto = media.uploadListingPhoto;
export const discardUpload = media.discardUpload;
export const importMediaFromUrl = media.importMediaFromUrl;

export function useMediaUpload(resolveError?: (err: unknown) => string) {
  return useMediaUploadWith(media, resolveError);
}
