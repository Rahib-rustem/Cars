'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeftIcon, ArrowRightIcon, XIcon } from '../icons';

export interface MediaPreviewLightboxLabels {
  openFullscreen: string;
  close: string;
  previous: string;
  next: string;
  photoOf: (current: number, total: number) => string;
}

type LightboxItem =
  | { type: 'image'; url: string }
  | { type: 'video'; url: string };

interface Props {
  open: boolean;
  items: LightboxItem[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  labels: MediaPreviewLightboxLabels;
}

export function MediaPreviewLightbox({
  open,
  items,
  index,
  onIndexChange,
  onClose,
  labels,
}: Props) {
  const active = items[index];
  const showNav = items.length > 1;

  const goPrev = React.useCallback(() => {
    if (!showNav) return;
    onIndexChange((index - 1 + items.length) % items.length);
  }, [index, items.length, onIndexChange, showNav]);

  const goNext = React.useCallback(() => {
    if (!showNav) return;
    onIndexChange((index + 1) % items.length);
  }, [index, items.length, onIndexChange, showNav]);

  React.useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, goPrev, goNext]);

  if (!open || !active || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={labels.openFullscreen}
      className="fixed inset-0 z-[100] flex flex-col bg-black/95"
    >
      <div className="flex shrink-0 items-center justify-between px-4 py-3 text-white">
        <p className="text-sm font-medium tabular-nums" aria-live="polite">
          {labels.photoOf(index + 1, items.length)}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label={labels.close}
          className="rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <XIcon size={22} />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6">
        {active.type === 'video' ? (
          <video
            key={active.url}
            src={active.url}
            controls
            autoPlay
            playsInline
            className="max-h-[calc(100dvh-6rem)] max-w-full object-contain"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={active.url}
            alt=""
            className="max-h-[calc(100dvh-6rem)] max-w-full object-contain"
          />
        )}

        {showNav && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={labels.previous}
              className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/70 sm:left-5"
            >
              <ArrowLeftIcon size={22} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={labels.next}
              className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition hover:bg-black/70 sm:right-5"
            >
              <ArrowRightIcon size={22} />
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
