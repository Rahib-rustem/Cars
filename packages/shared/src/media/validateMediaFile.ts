import { BUSINESS_DOCUMENT_MEDIA, LISTING_MEDIA } from './constants';
import { readFileHeader, sniffImageContentType, sniffVideoContentType } from './sniffMedia';

export type MediaValidationError = 'type' | 'size' | 'empty' | 'dimensions' | 'duration';

export interface MediaValidationResult {
  ok: boolean;
  error?: MediaValidationError;
}

export function validateImageFile(file: File): MediaValidationResult {
  if (!file || file.size <= 0) {
    return { ok: false, error: 'empty' };
  }
  if (!LISTING_MEDIA.imageTypes.includes(file.type as (typeof LISTING_MEDIA.imageTypes)[number])) {
    return { ok: false, error: 'type' };
  }
  if (file.size > LISTING_MEDIA.maxImageBytes) {
    return { ok: false, error: 'size' };
  }
  return { ok: true };
}

export function validateVideoFile(file: File): MediaValidationResult {
  if (!file || file.size <= 0) {
    return { ok: false, error: 'empty' };
  }
  if (!LISTING_MEDIA.videoTypes.includes(file.type as (typeof LISTING_MEDIA.videoTypes)[number])) {
    return { ok: false, error: 'type' };
  }
  if (file.size > LISTING_MEDIA.maxVideoBytes) {
    return { ok: false, error: 'size' };
  }
  return { ok: true };
}

export function validateBusinessDocumentFile(file: File): MediaValidationResult {
  if (!file || file.size <= 0) {
    return { ok: false, error: 'empty' };
  }
  if (!BUSINESS_DOCUMENT_MEDIA.types.includes(file.type as (typeof BUSINESS_DOCUMENT_MEDIA.types)[number])) {
    return { ok: false, error: 'type' };
  }
  if (file.size > BUSINESS_DOCUMENT_MEDIA.maxBytes) {
    return { ok: false, error: 'size' };
  }
  return { ok: true };
}

/** Listing photos: size + magic bytes (+ optional MIME) + pixel dimensions. */
export async function validateListingImageFile(file: File): Promise<MediaValidationResult> {
  if (!file || file.size <= 0) {
    return { ok: false, error: 'empty' };
  }
  if (file.size > LISTING_MEDIA.maxImageBytes) {
    return { ok: false, error: 'size' };
  }
  if (
    file.type &&
    !LISTING_MEDIA.imageTypes.includes(file.type as (typeof LISTING_MEDIA.imageTypes)[number])
  ) {
    return { ok: false, error: 'type' };
  }

  const header = await readFileHeader(file, 16);
  const sniffed = sniffImageContentType(header);
  if (!sniffed) {
    return { ok: false, error: 'type' };
  }
  if (file.type && file.type !== sniffed) {
    return { ok: false, error: 'type' };
  }

  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    bitmap.close();
    const minEdge = Math.min(width, height);
    const maxEdge = Math.max(width, height);
    if (
      minEdge < LISTING_MEDIA.minImageEdgePx ||
      maxEdge > LISTING_MEDIA.maxImageEdgePx
    ) {
      return { ok: false, error: 'dimensions' };
    }
  } catch {
    return { ok: false, error: 'type' };
  }

  return { ok: true };
}

function probeVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
    };

    video.onloadedmetadata = () => {
      const duration = video.duration;
      cleanup();
      if (!Number.isFinite(duration) || duration <= 0) {
        reject(new Error('invalid duration'));
        return;
      }
      resolve(duration);
    };
    video.onerror = () => {
      cleanup();
      reject(new Error('video probe failed'));
    };
    video.src = url;
  });
}

/** Listing video: size + magic bytes (+ optional MIME) + duration bounds. */
export async function validateListingVideoFile(file: File): Promise<MediaValidationResult> {
  if (!file || file.size <= 0) {
    return { ok: false, error: 'empty' };
  }
  if (file.size > LISTING_MEDIA.maxVideoBytes) {
    return { ok: false, error: 'size' };
  }
  if (
    file.type &&
    !LISTING_MEDIA.videoTypes.includes(file.type as (typeof LISTING_MEDIA.videoTypes)[number])
  ) {
    return { ok: false, error: 'type' };
  }

  const header = await readFileHeader(file, 64);
  const sniffed = sniffVideoContentType(header);
  if (!sniffed) {
    return { ok: false, error: 'type' };
  }
  // Browsers often report MOV as video/mp4 (and vice versa) — both are allowed.
  if (
    file.type &&
    sniffed !== file.type &&
    !(LISTING_MEDIA.videoTypes as readonly string[]).includes(file.type)
  ) {
    return { ok: false, error: 'type' };
  }

  if (typeof document === 'undefined') {
    return { ok: true };
  }

  try {
    const duration = await probeVideoDurationSeconds(file);
    if (
      duration < LISTING_MEDIA.minVideoSeconds ||
      duration > LISTING_MEDIA.maxVideoSeconds
    ) {
      return { ok: false, error: 'duration' };
    }
  } catch {
    return { ok: false, error: 'type' };
  }

  return { ok: true };
}

export type ListingImageErrorKey =
  | 'listing.media.imageEmpty'
  | 'listing.media.imageSize'
  | 'listing.media.imageDimensions'
  | 'listing.media.imageType';

export type ListingVideoErrorKey =
  | 'listing.media.videoEmpty'
  | 'listing.media.videoSize'
  | 'listing.media.videoDuration'
  | 'listing.media.videoType';

export function listingImageErrorKey(error: MediaValidationError): ListingImageErrorKey {
  switch (error) {
    case 'empty':
      return 'listing.media.imageEmpty';
    case 'size':
      return 'listing.media.imageSize';
    case 'dimensions':
      return 'listing.media.imageDimensions';
    default:
      return 'listing.media.imageType';
  }
}

export function listingVideoErrorKey(error: MediaValidationError): ListingVideoErrorKey {
  switch (error) {
    case 'empty':
      return 'listing.media.videoEmpty';
    case 'size':
      return 'listing.media.videoSize';
    case 'duration':
      return 'listing.media.videoDuration';
    default:
      return 'listing.media.videoType';
  }
}
