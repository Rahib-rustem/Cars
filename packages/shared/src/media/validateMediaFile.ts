import { BUSINESS_DOCUMENT_MEDIA, LISTING_MEDIA } from './constants';
import { inspectImageQuality } from './imageQuality';
import { readFileHeader, sniffImageContentType, sniffVideoContentType } from './sniffMedia';

export type MediaValidationError =
  | 'type'
  | 'size'
  | 'empty'
  | 'dimensions'
  | 'duration'
  | 'blur'
  | 'framed'
  | 'screenshot'
  /** Not a rejection — the video exceeds maxVideoSeconds but is still within
   * maxRawVideoSecondsBeforeTrim. The caller should open the trim UI, not show an error. */
  | 'needsTrim';

export interface MediaValidationResult {
  ok: boolean;
  error?: MediaValidationError;
}

export interface VideoValidationResult extends MediaValidationResult {
  /** Set whenever the duration probe actually ran (success or 'duration'/'needsTrim') — lets
   * the trim UI open pre-seeded with the real duration without re-probing the file. */
  durationSeconds?: number;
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

/**
 * The ORIGINAL listing photo, before the browser shrinks it: over the pixel cap is refused as
 * "too small or too big" (the same message as before). Without this, shrinking would let a 45 MP
 * original through once the short edge is kept at 640 px (MEDIA-WEB-030 fix).
 */
export async function checkOriginalListingImagePixels(file: File): Promise<MediaValidationResult> {
  if (typeof createImageBitmap !== 'function') return { ok: true };
  try {
    const bitmap = await createImageBitmap(file);
    try {
      return bitmap.width * bitmap.height > LISTING_MEDIA.maxImagePixels
        ? { ok: false, error: 'dimensions' }
        : { ok: true };
    } finally {
      bitmap.close();
    }
  } catch {
    return { ok: true }; // not decodable here — validateListingImageFile reports it after the resize step
  }
}

/** Listing photos: size + magic bytes + dimensions + blur/frame/screenshot heuristics. */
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
    try {
      const minEdge = Math.min(bitmap.width, bitmap.height);
      const maxEdge = Math.max(bitmap.width, bitmap.height);
      if (
        minEdge < LISTING_MEDIA.minImageEdgePx ||
        maxEdge > LISTING_MEDIA.maxImageEdgePx
      ) {
        return { ok: false, error: 'dimensions' };
      }
      const quality = inspectImageQuality(bitmap);
      if (quality) {
        return { ok: false, error: quality };
      }
    } finally {
      bitmap.close();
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
export async function validateListingVideoFile(file: File): Promise<VideoValidationResult> {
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
    return { ...classifyVideoDuration(duration), durationSeconds: duration };
  } catch {
    return { ok: false, error: 'type' };
  }
}

/**
 * Pure duration-threshold decision, split out from validateListingVideoFile so it's testable
 * without mocking an HTMLVideoElement (jsdom has no real media pipeline — probeVideoDurationSeconds
 * itself isn't practically unit-testable, but the actual rule it feeds into is).
 */
export function classifyVideoDuration(durationSeconds: number): Pick<VideoValidationResult, 'ok' | 'error'> {
  if (
    durationSeconds < LISTING_MEDIA.minVideoSeconds ||
    durationSeconds > LISTING_MEDIA.maxRawVideoSecondsBeforeTrim
  ) {
    return { ok: false, error: 'duration' };
  }
  if (durationSeconds > LISTING_MEDIA.maxVideoSeconds) {
    return { ok: false, error: 'needsTrim' };
  }
  return { ok: true };
}

export type ListingImageErrorKey =
  | 'listing.media.imageEmpty'
  | 'listing.media.imageSize'
  | 'listing.media.imageDimensions'
  | 'listing.media.imageType'
  | 'listing.media.imageBlurry'
  | 'listing.media.imageFramed'
  | 'listing.media.imageScreenshot';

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
    case 'blur':
      return 'listing.media.imageBlurry';
    case 'framed':
      return 'listing.media.imageFramed';
    case 'screenshot':
      return 'listing.media.imageScreenshot';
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
