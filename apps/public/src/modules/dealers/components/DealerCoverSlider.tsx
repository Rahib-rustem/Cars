'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon } from '@cars/ui/icons';
import { Button } from '@/design-system';
import { ListingImage } from '@/shared/components/ListingImage';

const AUTO_MS = 5000;

interface Props {
  urls: string[];
  alt: string;
  labels: {
    previous: string;
    next: string;
    /** Use {{current}} and {{total}} placeholders */
    photoOf: string;
  };
}

export function DealerCoverSlider({ urls, alt, labels }: Props) {
  const photos = urls.filter((u) => Boolean(u?.trim()));
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = photos.length;
  const safeIndex = count === 0 ? 0 : index % count;
  const multi = count > 1;

  const goPrev = useCallback(() => {
    if (!multi) return;
    setIndex((i) => (i - 1 + count) % count);
  }, [count, multi]);

  const goNext = useCallback(() => {
    if (!multi) return;
    setIndex((i) => (i + 1) % count);
  }, [count, multi]);

  useEffect(() => {
    if (!multi || paused) return;
    const id = window.setInterval(goNext, AUTO_MS);
    return () => window.clearInterval(id);
  }, [goNext, multi, paused]);

  const photoOfLabel = labels.photoOf
    .replace('{{current}}', String(safeIndex + 1))
    .replace('{{total}}', String(count));

  if (count === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-200 via-slate-100 to-orange-50 px-8 text-center">
        <span className="line-clamp-2 text-base font-semibold text-slate-500 sm:text-lg">{alt}</span>
      </div>
    );
  }

  return (
    <div
      className="group relative h-full w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {photos.map((url, i) => (
        <div
          key={`${url}-${i}`}
          aria-hidden={i !== safeIndex}
          className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${
            i === safeIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          <ListingImage
            src={url}
            alt={i === safeIndex ? alt : ''}
            fill
            className="object-cover"
            sizes="100vw"
            priority={i === 0}
          />
        </div>
      ))}

      {multi && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={goPrev}
            aria-label={labels.previous}
            className="absolute left-3 top-1/2 z-[1] h-9 w-9 -translate-y-1/2 rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/55 hover:text-white focus-visible:ring-inset focus-visible:ring-white"
          >
            <ArrowLeftIcon size={18} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={goNext}
            aria-label={labels.next}
            className="absolute right-3 top-1/2 z-[1] h-9 w-9 -translate-y-1/2 rounded-full bg-black/40 text-white backdrop-blur-sm hover:bg-black/55 hover:text-white focus-visible:ring-inset focus-visible:ring-white"
          >
            <ArrowRightIcon size={18} />
          </Button>
          <span
            className="pointer-events-none absolute bottom-3 right-3 z-[1] rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium tabular-nums text-white backdrop-blur-sm"
            aria-live="polite"
          >
            {photoOfLabel}
          </span>
        </>
      )}
    </div>
  );
}
