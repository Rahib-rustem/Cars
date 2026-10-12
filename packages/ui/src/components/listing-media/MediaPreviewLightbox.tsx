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
  /** Only needed when videoTrimRange is ever passed. */
  play?: string;
  pause?: string;
}

type LightboxItem =
  | { type: 'image'; url: string }
  | { type: 'video'; url: string };

export interface VideoTrimRange {
  trimStartSeconds: number;
  trimEndSeconds: number;
}

interface Props {
  open: boolean;
  items: LightboxItem[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  labels: MediaPreviewLightboxLabels;
  /** When set and the active item is a video, constrains playback to [start, end] and loops
   * within it instead of playing the whole file. For a video that hasn't actually been trimmed
   * server-side yet (a guest's pending upload — that only happens at publish) this is the only
   * way to show the user what they actually selected instead of the full untrimmed source. */
  videoTrimRange?: VideoTrimRange | null;
}

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function MediaPreviewLightbox({
  open,
  items,
  index,
  onIndexChange,
  onClose,
  labels,
  videoTrimRange,
}: Props) {
  const active = items[index];
  const showNav = items.length > 1;
  const trim = active?.type === 'video' ? videoTrimRange : null;

  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [previewTime, setPreviewTime] = React.useState(trim?.trimStartSeconds ?? 0);

  React.useEffect(() => {
    setIsPlaying(false);
    setPreviewTime(trim?.trimStartSeconds ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the active item changes
  }, [active?.url]);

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

  function seekToTrimStart() {
    if (trim && videoRef.current) videoRef.current.currentTime = trim.trimStartSeconds;
  }

  function handleTimeUpdate() {
    const video = videoRef.current;
    if (!video || !trim) return;
    setPreviewTime(video.currentTime);
    if (video.currentTime >= trim.trimEndSeconds) {
      video.currentTime = trim.trimStartSeconds;
    }
  }

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      if (trim && (video.currentTime < trim.trimStartSeconds || video.currentTime >= trim.trimEndSeconds)) {
        video.currentTime = trim.trimStartSeconds;
      }
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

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
          trim ? (
            <div className="relative max-h-[calc(100dvh-6rem)] max-w-full">
              <video
                key={active.url}
                ref={videoRef}
                src={active.url}
                playsInline
                className="max-h-[calc(100dvh-6rem)] max-w-full object-contain"
                onLoadedMetadata={seekToTrimStart}
                onTimeUpdate={handleTimeUpdate}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
              />
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? labels.pause : labels.play}
                className="absolute inset-0 flex items-center justify-center"
              >
                {!isPlaying && (
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white">
                    <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                )}
              </button>
              <span className="absolute bottom-3 left-3 rounded bg-black/60 px-1.5 py-0.5 text-xs font-medium tabular-nums text-white">
                {formatTime(Math.min(trim.trimEndSeconds - trim.trimStartSeconds, Math.max(0, previewTime - trim.trimStartSeconds)))}
                {' / '}
                {formatTime(trim.trimEndSeconds - trim.trimStartSeconds)}
              </span>
            </div>
          ) : (
            <video
              key={active.url}
              src={active.url}
              controls
              autoPlay
              playsInline
              className="max-h-[calc(100dvh-6rem)] max-w-full object-contain"
            />
          )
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
