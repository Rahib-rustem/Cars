/** Platform media limits — aligned with docs/MEDIA.md §13 */

export const LISTING_MEDIA = {
  maxImages: 20,
  maxVideos: 1,
  maxImageBytes: 10 * 1024 * 1024,
  maxVideoBytes: 200 * 1024 * 1024,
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
