'use client';

import { useCallback, useState } from 'react';
import {
  LISTING_MEDIA,
  DealerImageValidationError,
  validateDealerImageFile,
  contentTypeFromBytes,
  listingImageErrorKey,
  listingVideoErrorKey,
  validateListingImageFile,
  validateListingVideoFile,
} from '@cars/shared/media';
import { getApiErrorMessage } from '@cars/shared/errors';
import type { TranslationKey } from '@cars/shared/i18n';
import { apiClient } from '@/shared/libs/api';

interface PresignedResponse {
  uploadUrl: string;
  publicUrl: string;
  width?: number;
  height?: number;
}

/** Dimensions /media/confirm already read for an image, keyed by its public URL — lets the
 * create-listing submit pass them straight to the backend instead of the server re-fetching +
 * re-decoding the same file a second time (see CarService.attachMedia). Module-level cache is
 * fine here: it only ever grows by a page's own uploads and is scoped to that page load. */
const uploadedImageDimensions = new Map<string, { width: number; height: number }>();

export function getUploadedImageDimensions(url: string): { width: number; height: number } | undefined {
  return uploadedImageDimensions.get(url);
}

function readCsrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.split(';').map((p) => p.trim()).find((p) => p.startsWith('XSRF-TOKEN='));
  if (!match) return null;
  return decodeURIComponent(match.slice('XSRF-TOKEN='.length));
}

/** Thrown by the S3/local PUT step — carries enough detail (status, kind) to actually diagnose
 * a failure afterward, unlike a bare Error('Upload failed') which left zero trace of why a
 * user's upload failed (a real report: generic error, no way to tell what went wrong). */
export class MediaPutError extends Error {
  constructor(public kind: 'network' | 'server', public status: number, public statusText: string) {
    super(`Media PUT failed (${kind}): ${status} ${statusText}`);
    this.name = 'MediaPutError';
  }
}

async function putFile(uploadUrl: string, file: File, isLocalApiUpload: boolean, contentType: string): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': contentType };
  return fetch(uploadUrl, {
    method: 'PUT',
    body: file,
    headers: isLocalApiUpload
      ? {
          ...headers,
          ...(readCsrfToken() ? { 'X-XSRF-TOKEN': readCsrfToken()! } : {}),
        }
      : headers,
    credentials: isLocalApiUpload ? 'include' : 'omit',
  });
}

const PUT_RETRY_DELAYS_MS = [500, 1500];

/** A dropped connection mid-upload (common on mobile) is the most likely real cause behind a
 * bare "upload failed" — retry transient failures (network error or 5xx) before giving up. A
 * 4xx means the presigned URL/request itself is wrong; retrying won't fix that. */
async function putFileWithRetry(uploadUrl: string, file: File, isLocalApiUpload: boolean, contentType: string): Promise<void> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= PUT_RETRY_DELAYS_MS.length; attempt++) {
    try {
      const res = await putFile(uploadUrl, file, isLocalApiUpload, contentType);
      if (res.ok) return;
      if (res.status < 500) {
        throw new MediaPutError('server', res.status, res.statusText);
      }
      lastError = new MediaPutError('server', res.status, res.statusText);
    } catch (err: unknown) {
      // fetch() itself throwing (not a Response at all) means the connection dropped —
      // offline, DNS failure, CORS block, timeout — genuinely different from a server 5xx.
      lastError = err instanceof MediaPutError ? err : new MediaPutError('network', 0, String(err));
    }
    if (attempt < PUT_RETRY_DELAYS_MS.length) {
      console.warn(`[media-upload] PUT attempt ${attempt + 1} failed, retrying:`, lastError);
      await new Promise((resolve) => window.setTimeout(resolve, PUT_RETRY_DELAYS_MS[attempt]));
    }
  }
  console.error('[media-upload] PUT failed after retries:', lastError);
  throw lastError instanceof Error ? lastError : new Error('Upload failed');
}

/** Resolves a user-facing message for any upload failure — distinguishing a dropped
 * connection, a server-side problem, and a specific backend validation error (watermark,
 * dimensions, etc., which already carries its own translated message) instead of collapsing
 * everything into one generic string that gives the user (and us, after the fact) no signal. */
export function resolveMediaUploadErrorMessage(
  err: unknown,
  fallback: string,
  t: (key: TranslationKey, replacements?: Record<string, string>) => string,
): string {
  if (err instanceof MediaPutError) {
    return err.kind === 'network'
      ? t('listing.media.uploadFailedNetwork')
      : t('listing.media.uploadFailedServer');
  }
  if (err instanceof DealerImageValidationError) return t(err.key);
  return getApiErrorMessage(err, fallback, t);
}

/** Only meaningful for VIDEO, and only required when the source exceeds LISTING_MEDIA.maxVideoSeconds
 * — see classifyVideoDuration / backend MediaService.resolveVideoTrim. */
export interface VideoTrimRange {
  trimStartSeconds: number;
  trimEndSeconds: number;
}

interface MediaDraftResponse {
  draftId: string;
}

/** Mints an anonymous upload draft for a not-yet-signed-in guest filling out create-listing
 * before the publish-time OTP step — see CreateListingView.ensureDraftId. Media picked before
 * login and after login go through the identical presign/confirm flow from here on; this is
 * the one extra call a guest's session makes, once, the first time they pick a file. */
export async function createMediaDraft(): Promise<string> {
  const { data } = await apiClient.post<MediaDraftResponse>('/media/draft');
  return data.draftId;
}

export async function uploadFileViaPresign(
  file: File,
  mediaType: 'IMAGE' | 'VIDEO' | 'LOGO' | 'COVER',
  trim?: VideoTrimRange,
  draftId?: string,
): Promise<string> {
  if (mediaType === 'LOGO' || mediaType === 'COVER') await validateDealerImageFile(file, mediaType);
  // declared from the bytes, not the name (the server's key extension follows it) — same as mobile
  const contentType = await contentTypeFromBytes(file);
  const { data } = await apiClient.post<PresignedResponse>('/media/presign', {
    filename: file.name,
    contentType,
    mediaType,
    fileSize: file.size,
    ...(draftId ? { draftId } : {}),
  });

  // Local media PUT goes through our API — send cookies + CSRF (not Bearer).
  const isLocalApiUpload =
    data.uploadUrl.includes('/api/media/local/') || data.uploadUrl.startsWith('/api/media/local/');
  await putFileWithRetry(data.uploadUrl, file, isLocalApiUpload, contentType);

  // Server re-checks size + magic bytes (S3 PUT can ignore signed Content-Type) and, for
  // images, returns the dimensions it just decoded — cache them so the eventual create/update
  // listing call can pass them straight through instead of the server re-fetching this same
  // file a second time (see CarService.attachMedia).
  const { data: confirmed } = await apiClient.post<PresignedResponse>('/media/confirm', {
    publicUrl: data.publicUrl,
    mediaType,
    ...(trim ? { trimStartSeconds: trim.trimStartSeconds, trimEndSeconds: trim.trimEndSeconds } : {}),
    ...(draftId ? { draftId } : {}),
  });
  if (confirmed.width != null && confirmed.height != null) {
    uploadedImageDimensions.set(data.publicUrl, { width: confirmed.width, height: confirmed.height });
  }
  return data.publicUrl;
}

/** Upper bound for one photo request — a full 10 MB original on a slow mobile connection. */
const PHOTO_UPLOAD_TIMEOUT_MS = 120_000;

/**
 * A listing photo goes to the server as it is — nothing is resized in the browser. The server
 * stores, validates and normalises it in this one call (POST /media/photos) and answers with the
 * stored copy's URL and size; that copy is what the form previews and the listing shows.
 */
export async function uploadListingPhoto(file: File, draftId?: string): Promise<string> {
  const { data } = await apiClient.post<PresignedResponse>('/media/photos', file, {
    params: draftId ? { draftId } : undefined,
    // informational — the server reads the type from the bytes — but no longer the name's guess
    headers: { 'Content-Type': await contentTypeFromBytes(file) },
    timeout: PHOTO_UPLOAD_TIMEOUT_MS,
  });
  if (data.width != null && data.height != null) {
    uploadedImageDimensions.set(data.publicUrl, { width: data.width, height: data.height });
  }
  return data.publicUrl;
}

/**
 * Deletes an upload the user removed from the form before it was ever on a listing (POST
 * /media/discard). Best effort: the tile is already gone, and the nightly orphan sweep removes the
 * file anyway — a failure is logged with its real cause, never shown. The server refuses a photo
 * that is already on a listing, so removing one while editing never deletes it here.
 */
export async function discardUpload(publicUrl: string, draftId?: string): Promise<void> {
  try {
    await apiClient.post('/media/discard', { publicUrl, ...(draftId ? { draftId } : {}) });
  } catch (err: unknown) {
    console.warn('[media-upload] discard failed, the nightly sweep will remove it:', publicUrl, err);
  }
}

/** Backend downloads the remote file and stores it in our S3/local storage. */
export async function importMediaFromUrl(
  sourceUrl: string,
  mediaType: 'IMAGE' | 'VIDEO' | 'LOGO' | 'COVER' = 'IMAGE',
): Promise<string> {
  const { data } = await apiClient.post<PresignedResponse>('/media/import-url', {
    url: sourceUrl,
    mediaType,
  });
  return data.publicUrl;
}

export function useMediaUpload(resolveError?: (err: unknown) => string) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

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
  }, [resolveError]);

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
  }, [resolveError]);

  const clearError = useCallback(() => setError(''), []);

  return { uploading, progress, error, uploadImages, uploadVideo, clearError, setError };
}
