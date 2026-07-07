/** Platform media limits — aligned with docs/MEDIA.md §13 */

export const LISTING_MEDIA = {
  maxImages: 20,
  maxVideos: 1,
  maxImageBytes: 10 * 1024 * 1024,
  maxVideoBytes: 200 * 1024 * 1024,
  imageTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
  videoTypes: ['video/mp4', 'video/quicktime'] as const,
} as const;

export type ListingImageMime = (typeof LISTING_MEDIA.imageTypes)[number];
export type ListingVideoMime = (typeof LISTING_MEDIA.videoTypes)[number];
