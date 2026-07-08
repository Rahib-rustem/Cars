'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/design-system';
import { ListingImage } from '@/shared/components/ListingImage';
import { ArrowLeftIcon, ArrowRightIcon } from '@cars/ui/icons';

export interface CarPhotoGalleryItem {
  id: number;
  url: string;
}

interface CarPhotoGalleryProps {
  photos: CarPhotoGalleryItem[];
  alt: string;
}

export function CarPhotoGallery({ photos, alt }: CarPhotoGalleryProps) {
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const lastIndex = photos.length - 1;
  const active = photos[index];

  const goTo = useCallback(
    (next: number) => {
      if (photos.length === 0) return;
      setIndex((next + photos.length) % photos.length);
    },
    [photos.length],
  );

  const goPrev = useCallback(() => goTo(index - 1), [goTo, index]);
  const goNext = useCallback(() => goTo(index + 1), [goTo, index]);

  useEffect(() => {
    if (index > lastIndex) setIndex(Math.max(0, lastIndex));
  }, [index, lastIndex]);

  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goPrev, goNext]);

  useEffect(() => {
    thumbRefs.current[index]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [index]);

  if (!active) return null;

  const showControls = photos.length > 1;

  return (
    <div className="space-y-3">
      <div
        className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-gray-100"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || !showControls) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const delta = endX - touchStartX.current;
          if (Math.abs(delta) >= 40) {
            if (delta < 0) goNext();
            else goPrev();
          }
          touchStartX.current = null;
        }}
      >
        <ListingImage
          key={active.url}
          src={active.url}
          alt={`${alt} — ${index + 1}`}
          fill
          className="object-cover"
          priority={index === 0}
          sizes="(max-width: 1024px) 100vw, 66vw"
        />

        {showControls && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/60"
            >
              <ArrowLeftIcon size={20} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition hover:bg-black/60"
            >
              <ArrowRightIcon size={20} />
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
              {index + 1} / {photos.length}
            </span>
          </>
        )}
      </div>

      {showControls && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {photos.map((photo, photoIndex) => (
            <button
              key={photo.id}
              ref={(el) => {
                thumbRefs.current[photoIndex] = el;
              }}
              type="button"
              aria-label={`Show photo ${photoIndex + 1}`}
              aria-current={photoIndex === index ? 'true' : undefined}
              onClick={() => setIndex(photoIndex)}
              className={cn(
                'relative aspect-square h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100',
                photoIndex === index
                  ? 'ring-2 ring-primary-600 ring-offset-2'
                  : 'opacity-80 hover:opacity-100',
              )}
            >
              <ListingImage
                src={photo.url}
                alt={`${alt} thumbnail ${photoIndex + 1}`}
                fill
                className="object-cover"
                sizes="80px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
