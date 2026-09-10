'use client';

import { useCallback, useState } from 'react';
import {
  LISTING_MEDIA,
  CoverValidationError,
  validateCoverFile,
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

async function putFile(uploadUrl: string, file: File, isLocalApiUpload: boolean): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': file.type };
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
async function putFileWithRetry(uploadUrl: string, file: File, isLocalApiUpload: boolean): Promise<void> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= PUT_RETRY_DELAYS_MS.length; attempt++) {
    try {
      const res = await putFile(uploadUrl, file, isLocalApiUpload);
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
  if (err instanceof CoverValidationError) return t(err.key);
  return getApiErrorMessage(err, fallback, t);
}

export async function uploadFileViaPresign(
  file: File,
  mediaType: 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'LOGO' | 'COVER',
): Promise<string> {
  if (mediaType === 'COVER') await validateCoverFile(file);
  const { data } = await apiClient.post<PresignedResponse>('/media/presign', {
    filename: file.name,
    contentType: file.type,
    mediaType,
    fileSize: file.size,
  });

  // Local media PUT goes through our API — send cookies + CSRF (not Bearer).
  const isLocalApiUpload =
    data.uploadUrl.includes('/api/media/local/') || data.uploadUrl.startsWith('/api/media/local/');
  await putFileWithRetry(data.uploadUrl, file, isLocalApiUpload);

  // Server re-checks size + magic bytes (S3 PUT can ignore signed Content-Type) and, for
  // images, returns the dimensions it just decoded — cache them so the eventual create/update
  // listing call can pass them straight through instead of the server re-fetching this same
  // file a second time (see CarService.attachMedia).
  const { data: confirmed } = await apiClient.post<PresignedResponse>('/media/confirm', {
    publicUrl: data.publicUrl,
    mediaType,
  });
  if (confirmed.width != null && confirmed.height != null) {
    uploadedImageDimensions.set(data.publicUrl, { width: confirmed.width, height: confirmed.height });
  }
  return data.publicUrl;
}

/** Backend downloads the remote file and stores it in our S3/local storage. */
export async function importMediaFromUrl(
  sourceUrl: string,
  mediaType: 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'LOGO' | 'COVER' = 'IMAGE',
): Promise<string> {
  const { data } = await apiClient.post<PresignedResponse>('/media/import-url', {
    url: sourceUrl,
    mediaType,
  });
  return data.publicUrl;
}

/** Upload guest-selected files after OTP login. Images upload concurrently — this whole call
 * sits behind the OTP modal (see CreateListingView.publishListing), and uploading one at a
 * time for several photos could push the total past the client request timeout on a slow
 * connection (a real report traced to exactly this). */
export async function uploadPendingMedia(
  images: File[],
  video: File | null,
  onProgress?: (message: string) => void,
): Promise<{ imageUrls: string[]; videoUrl: string }> {
  let completed = 0;
  const imageUrls = await Promise.all(
    images.map(async (image) => {
      const url = await uploadFileViaPresign(image, 'IMAGE');
      completed += 1;
      onProgress?.(`${completed}/${images.length}`);
      return url;
    }),
  );

  let videoUrl = '';
  if (video) {
    onProgress?.('video');
    videoUrl = await uploadFileViaPresign(video, 'VIDEO');
  }

  return { imageUrls, videoUrl };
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
        uploaded.push(await uploadFileViaPresign(file, 'IMAGE'));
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

  const uploadVideo = useCallback(async (file: File) => {
    const check = await validateListingVideoFile(file);
    if (!check.ok) {
      setError(listingVideoErrorKey(check.error ?? 'type'));
      return null;
    }

    setUploading(true);
    setError('');
    try {
      setProgress('1/1');
      return await uploadFileViaPresign(file, 'VIDEO');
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
