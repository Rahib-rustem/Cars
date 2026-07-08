'use client';

import { ListingPhotoGallery, type ListingPhotoGalleryItem } from '@cars/ui/listing-photo-gallery';
import { ListingImage } from '@/shared/components/ListingImage';
import { useI18n } from '@/shared/contexts/I18nContext';

interface CarPhotoGalleryProps {
  photos: ListingPhotoGalleryItem[];
  alt: string;
}

export function CarPhotoGallery({ photos, alt }: CarPhotoGalleryProps) {
  const { t } = useI18n();

  return (
    <ListingPhotoGallery
      photos={photos}
      alt={alt}
      labels={{
        previous: t('common.previous'),
        next: t('common.next'),
        openFullscreen: t('listing.gallery.openFullscreen'),
        close: t('listing.gallery.close'),
        photoOf: (current, total) =>
          t('listing.gallery.photoOf', {
            current: String(current),
            total: String(total),
          }),
        thumbnails: t('listing.gallery.thumbnails'),
        scrollLeft: t('listing.gallery.scrollLeft'),
        scrollRight: t('listing.gallery.scrollRight'),
      }}
      renderImage={({ src, alt: imageAlt, className, fill, priority, sizes, loading }) => (
        <ListingImage
          src={src}
          alt={imageAlt}
          fill={fill}
          className={className}
          priority={priority}
          sizes={sizes}
          loading={loading}
        />
      )}
    />
  );
}

export type { ListingPhotoGalleryItem as CarPhotoGalleryItem };
