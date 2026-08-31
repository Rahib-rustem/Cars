'use client';

import { ListingPhotoGallery, type ListingPhotoGalleryItem } from '@cars/ui/listing-photo-gallery';
import { ListingImage } from '@/shared/components/ListingImage';
import { useI18n } from '@/shared/contexts/I18nContext';

interface CarPhotoGalleryProps {
  items: ListingPhotoGalleryItem[];
  alt: string;
  overlay?: React.ReactNode;
}

export function CarPhotoGallery({ items, alt, overlay }: CarPhotoGalleryProps) {
  const { t } = useI18n();

  if (items.length === 0) return null;

  return (
    <ListingPhotoGallery
      photos={items}
      alt={alt}
      overlay={overlay}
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
        video: t('listing.media.previewVideo'),
      }}
      renderImage={({ src, alt: imageAlt, className, fill, priority, sizes, loading, onLoad }) => (
        <ListingImage
          src={src}
          alt={imageAlt}
          fill={fill}
          className={className}
          priority={priority}
          sizes={sizes}
          loading={loading}
          onLoad={onLoad}
        />
      )}
    />
  );
}

export type { ListingPhotoGalleryItem as CarPhotoGalleryItem };
