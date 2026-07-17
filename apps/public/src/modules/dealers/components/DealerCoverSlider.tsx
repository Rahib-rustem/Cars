'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon } from '@cars/ui/icons';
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
      <div className="h-full w-full bg-gradient-to-br from-slate-200 via-slate-100 to-orange-50" />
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
          <button
            type="button"
            onClick={goPrev}
            aria-label={labels.previous}
            className="absolute left-3 top-1/2 z-[1] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
          >
            <ArrowLeftIcon size={18} />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label={labels.next}
            className="absolute right-3 top-1/2 z-[1] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
          >
            <ArrowRightIcon size={18} />
          </button>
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
