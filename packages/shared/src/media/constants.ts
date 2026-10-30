/** Platform media limits — aligned with listing create rules (buyer/seller MVP). */

export const LISTING_MEDIA = {
  minImages: 3,
  maxImages: 25,
  maxVideos: 1,
  maxImageBytes: 10 * 1024 * 1024,
  maxVideoBytes: 200 * 1024 * 1024,
  /** Shortest side — rejects tiny / placeholder images. */
  minImageEdgePx: 640,
  /** Longest side — rejects absurd / non-photo dumps. */
  maxImageEdgePx: 10_000,
  /** Total pixels of the ORIGINAL photo — same cap as the server (ListingMediaLimits.MAX_IMAGE_PIXELS,
   * decompression-bomb guard). Checked before the browser shrinks the photo, so shrinking never
   * turns a refused original into an accepted upload. */
  maxImagePixels: 40_000_000,
  /** Reject accidental taps; still easy for a short phone clip. */
  minVideoSeconds: 5,
  /** Phone-friendly hard cap (guide soft-target stays ~30–90s). */
  maxVideoSeconds: 90,
  /** Above maxVideoSeconds but within this, the trim UI lets the user cut down to
   * maxVideoSeconds instead of a hard rejection — see MediaService.resolveVideoTrim. Above
   * this even trimming won't help; not a realistic car-listing clip. */
  maxRawVideoSecondsBeforeTrim: 600,
  imageTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
  videoTypes: ['video/mp4', 'video/quicktime'] as const,
} as const;

/** Business application docs — images + PDF (aligned with MediaService DOCUMENT). */
export const BUSINESS_DOCUMENT_MEDIA = {
  maxBytes: 10 * 1024 * 1024,
  types: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const,
} as const;

export type ListingImageMime = (typeof LISTING_MEDIA.imageTypes)[number];
export type ListingVideoMime = (typeof LISTING_MEDIA.videoTypes)[number];
export type BusinessDocumentMime = (typeof BUSINESS_DOCUMENT_MEDIA.types)[number];
