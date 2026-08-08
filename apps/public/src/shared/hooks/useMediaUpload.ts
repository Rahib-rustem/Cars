'use client';

import { useCallback, useState } from 'react';
import {
  LISTING_MEDIA,
  listingImageErrorKey,
  listingVideoErrorKey,
  validateListingImageFile,
  validateListingVideoFile,
} from '@cars/shared/media';
import { apiClient } from '@/shared/libs/api';

interface PresignedResponse {
  uploadUrl: string;
  publicUrl: string;
}

function readCsrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.split(';').map((p) => p.trim()).find((p) => p.startsWith('XSRF-TOKEN='));
  if (!match) return null;
  return decodeURIComponent(match.slice('XSRF-TOKEN='.length));
}

export async function uploadFileViaPresign(
  file: File,
  mediaType: 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'LOGO',
): Promise<string> {
  const { data } = await apiClient.post<PresignedResponse>('/media/presign', {
    filename: file.name,
    contentType: file.type,
    mediaType,
    fileSize: file.size,
  });

  const headers: Record<string, string> = { 'Content-Type': file.type };
  // Local media PUT goes through our API — send cookies + CSRF (not Bearer).
  const isLocalApiUpload =
    data.uploadUrl.includes('/api/media/local/') || data.uploadUrl.startsWith('/api/media/local/');
  const res = await fetch(data.uploadUrl, {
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
  if (!res.ok) throw new Error('Upload failed');

  // Server re-checks size + magic bytes (S3 PUT can ignore signed Content-Type).
  await apiClient.post('/media/confirm', {
    publicUrl: data.publicUrl,
    mediaType,
  });
  return data.publicUrl;
}

/** Backend downloads the remote file and stores it in our S3/local storage. */
export async function importMediaFromUrl(
  sourceUrl: string,
  mediaType: 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'LOGO' = 'IMAGE',
): Promise<string> {
  const { data } = await apiClient.post<PresignedResponse>('/media/import-url', {
    url: sourceUrl,
    mediaType,
  });
  return data.publicUrl;
}

/** Upload guest-selected files after OTP login. */
export async function uploadPendingMedia(
  images: File[],
  video: File | null,
  onProgress?: (message: string) => void,
): Promise<{ imageUrls: string[]; videoUrl: string }> {
  const imageUrls: string[] = [];

  for (let i = 0; i < images.length; i++) {
    onProgress?.(`${i + 1}/${images.length}`);
    imageUrls.push(await uploadFileViaPresign(images[i], 'IMAGE'));
  }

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
