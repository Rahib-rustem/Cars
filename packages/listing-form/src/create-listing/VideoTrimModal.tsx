'use client';

import { useEffect, useRef, useState } from 'react';
import { Modal } from '@cars/ui/overlays';
import { Button, cn } from '@cars/ui';
import { useListingFormI18n } from '../env/ListingFormEnv';
import { LISTING_MEDIA } from '@cars/shared/media';

interface Props {
  file: File;
  /** Real duration already read once by validateListingVideoFile — avoids re-probing. */
  durationSeconds: number;
  /** For a signed-in upload this uploads + waits for the real server-side trim to finish before
   * resolving — the modal stays open and shows a processing state for that whole wait, rather
   * than closing immediately and leaving the gallery showing the untrimmed original for however
   * long compression takes. Reject to keep the modal open with an inline retry prompt. */
  onConfirm: (trimStartSeconds: number, trimEndSeconds: number) => Promise<void> | void;
  onCancel: () => void;
}

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

type Handle = 'start' | 'end';

const FILMSTRIP_FRAME_COUNT = 10;

function waitForEvent(target: HTMLVideoElement, event: string): Promise<void> {
  return new Promise((resolve) => {
    const handler = () => {
      target.removeEventListener(event, handler);
      resolve();
    };
    target.addEventListener(event, handler);
  });
}

/**
 * Pulls FILMSTRIP_FRAME_COUNT evenly-spaced frames out of the source video via a hidden <video>
 * + <canvas> — a real decode of the user's own file, not a placeholder. Runs against its own
 * off-screen video element (not the visible preview player) so scrubbing through timestamps to
 * capture frames never flickers the frame the user is actually looking at.
 */
function useFilmstrip(objectUrl: string | null, durationSeconds: number) {
  const hiddenVideoRef = useRef<HTMLVideoElement>(null);
  const [frames, setFrames] = useState<string[]>([]);

  useEffect(() => {
    if (!objectUrl || !durationSeconds || durationSeconds <= 0) return;
    const video = hiddenVideoRef.current;
    if (!video) return;

    let cancelled = false;
    setFrames([]);

    async function extract() {
      if (video!.readyState < 1) {
        await waitForEvent(video!, 'loadedmetadata');
      }
      if (cancelled) return;

      const canvas = document.createElement('canvas');
      canvas.width = video!.videoWidth || 160;
      canvas.height = video!.videoHeight || 90;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      for (let i = 0; i < FILMSTRIP_FRAME_COUNT; i++) {
        if (cancelled) return;
        const t = Math.min(
          durationSeconds - 0.05,
          Math.max(0, (i / (FILMSTRIP_FRAME_COUNT - 1)) * durationSeconds),
        );
        video!.currentTime = t;
        await waitForEvent(video!, 'seeked');
        if (cancelled) return;
        try {
          ctx.drawImage(video!, 0, 0, canvas.width, canvas.height);
          const url = canvas.toDataURL('image/jpeg', 0.6);
          if (!cancelled) setFrames((prev) => [...prev, url]);
        } catch {
          // A frame failing to decode shouldn't block the rest of the strip or the trim flow.
        }
      }
    }

    void extract();
    return () => {
      cancelled = true;
    };
  }, [objectUrl, durationSeconds]);

  return { hiddenVideoRef, frames };
}

/**
 * Lets the user pick which part of an over-length video to keep (server enforces the same
 * [minVideoSeconds, maxVideoSeconds] window — see MediaService.resolveVideoTrim). A single
 * timeline with two draggable handles over a real filmstrip of the clip's own frames — the
 * familiar video-editor pattern (CapCut/Instagram/TikTok-style trim) — so the user can see what
 * they're cutting, not just blind numbers.
 */
export function VideoTrimModal({ file, durationSeconds, onConfirm, onCancel }: Props) {
  const { t } = useListingFormI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const maxLength = LISTING_MEDIA.maxVideoSeconds;
  const minLength = LISTING_MEDIA.minVideoSeconds;

  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(Math.min(durationSeconds, maxLength));
  const [dragging, setDragging] = useState<Handle | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitFailed, setSubmitFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [previewTime, setPreviewTime] = useState(0);
  const { hiddenVideoRef, frames } = useFilmstrip(objectUrl, durationSeconds);

  // Create + revoke as one atomic pair inside the same effect (rather than creating in a useState
  // initializer and revoking in a separate effect) — React Strict Mode's dev-only mount → cleanup
  // → remount cycle would otherwise revoke the very first URL before the real mount's <video>
  // elements ever get to load it, which surfaced as both players throwing MEDIA_ELEMENT_ERROR
  // ("Format error") even though the uploaded file itself decoded fine.
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Real bug a user hit: dragging a handle fires a seekPreview on every pointermove — for a
  // mouse drag that's a dozen-plus calls within a few hundred ms. Assigning `currentTime`
  // immediately on every single one of those interrupts the previous seek's decode before it
  // ever delivers a frame; for some encodes (confirmed: a multi-pass filter_complex output with
  // a non-standard frame rate) the decoder never recovers from that — readyState gets stuck at
  // HAVE_METADATA and playback silently never starts, even though `paused` correctly flips to
  // false. Coalescing to at most one real seek per animation frame (last value wins) fixes it:
  // the UI (handle position, labels, filmstrip dimming) still updates every event via React
  // state, only the actual decoder seek is throttled.
  const pendingSeekRef = useRef<number | null>(null);
  const seekRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (seekRafRef.current != null) cancelAnimationFrame(seekRafRef.current);
    };
  }, []);

  function seekPreview(time: number) {
    setPreviewTime(time);
    pendingSeekRef.current = time;
    if (seekRafRef.current != null) return;
    seekRafRef.current = requestAnimationFrame(() => {
      seekRafRef.current = null;
      if (videoRef.current && pendingSeekRef.current != null) {
        videoRef.current.currentTime = pendingSeekRef.current;
      }
    });
  }

  function handleStartChange(value: number) {
    const clampedStart = Math.max(0, Math.min(value, durationSeconds - minLength));
    let nextEnd = end;
    if (nextEnd - clampedStart > maxLength) nextEnd = clampedStart + maxLength;
    if (nextEnd - clampedStart < minLength) nextEnd = Math.min(durationSeconds, clampedStart + minLength);
    setStart(clampedStart);
    setEnd(nextEnd);
    seekPreview(clampedStart);
  }

  function handleEndChange(value: number) {
    const clampedEnd = Math.min(durationSeconds, Math.max(value, minLength));
    let nextStart = start;
    if (clampedEnd - nextStart > maxLength) nextStart = clampedEnd - maxLength;
    if (clampedEnd - nextStart < minLength) nextStart = Math.max(0, clampedEnd - minLength);
    setStart(nextStart);
    setEnd(clampedEnd);
    seekPreview(clampedEnd);
  }

  function timeFromClientX(clientX: number): number {
    const el = trackRef.current;
    if (!el || durationSeconds <= 0) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
    return Math.min(1, Math.max(0, ratio)) * durationSeconds;
  }

  function beginDrag(which: Handle) {
    return (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setDragging(which);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Pointer capture isn't available in every environment (e.g. jsdom) — dragging still
        // works via the move handler below, it just won't survive the pointer leaving the handle.
      }
    };
  }

  function onDragMove(which: Handle) {
    return (e: React.PointerEvent<HTMLButtonElement>) => {
      if (dragging !== which) return;
      const time = timeFromClientX(e.clientX);
      if (which === 'start') handleStartChange(time);
      else handleEndChange(time);
    };
  }

  function endDrag() {
    setDragging(null);
  }

  function nudge(which: Handle, deltaSeconds: number) {
    if (which === 'start') handleStartChange(start + deltaSeconds);
    else handleEndChange(end + deltaSeconds);
  }

  function onHandleKeyDown(which: Handle) {
    return (e: React.KeyboardEvent<HTMLButtonElement>) => {
      const step = e.shiftKey ? 5 : 1;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        nudge(which, -step);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        nudge(which, step);
      } else if (e.key === 'Home') {
        e.preventDefault();
        if (which === 'start') handleStartChange(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        if (which === 'end') handleEndChange(durationSeconds);
      }
    };
  }

  // No native controls — this player must only ever look like it's playing the trimmed clip, not
  // the full 96s source paused somewhere in the middle of it. Play loops within [start, end] (the
  // same "preview the selection" behavior real trim tools use — CapCut, Photos, etc.), and the
  // time readout below is relative to the selection (0:00 → selectedLength), not the source file's
  // own absolute position.
  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      if (video.currentTime < start || video.currentTime >= end) {
        video.currentTime = start;
      }
      // play() returns a Promise that REJECTS (AbortError) if pause() fires before it resolves —
      // a real race on fast double-clicks or the modal closing mid-play. Left unhandled, Next.js
      // dev mode surfaces that rejection as a blocking full-screen error overlay, which looks like
      // the whole feature broke even though nothing is actually wrong.
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  // No onSeeking clamp here on purpose — this player has no native scrub bar (custom overlay
  // only), so the only seeks that ever happen are the programmatic ones below, already bounded
  // by their own math. An onSeeking handler that re-clamps `currentTime` on every native
  // 'seeking' event used to be here for when native controls still existed; left in after that,
  // it raced the drag's own seeks via a stale start/end closure and could leave the decoder
  // stuck re-seeking indefinitely (readyState parked at HAVE_METADATA, play() a visible no-op) —
  // a real bug a user hit while dragging a handle.
  function handleTimeUpdate() {
    const video = videoRef.current;
    if (!video) return;
    setPreviewTime(video.currentTime);
    if (video.currentTime >= end) {
      video.currentTime = start;
    }
  }

  async function handleConfirmClick() {
    setSubmitFailed(false);
    setSubmitting(true);
    try {
      await onConfirm(start, end);
      // Success unmounts this modal from the parent (trimCandidate cleared) — nothing left to
      // do here; this component may already be gone by the time this line would otherwise run.
    } catch {
      setSubmitFailed(true);
      setSubmitting(false);
    }
  }

  const selectedLength = end - start;
  const outOfRange = selectedLength < minLength || selectedLength > maxLength;
  const pctFor = (time: number) => (durationSeconds > 0 ? (time / durationSeconds) * 100 : 0);
  const startPct = pctFor(start);
  const endPct = pctFor(end);
  const framesReady = frames.length >= FILMSTRIP_FRAME_COUNT;

  return (
    <Modal
      open
      onClose={submitting ? () => {} : onCancel}
      title={t('listing.media.trim.title')}
      className="max-w-lg"
      footer={
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting} className="flex-1">
            {t('action.cancel')}
          </Button>
          <Button
            type="button"
            onClick={handleConfirmClick}
            disabled={outOfRange || submitting}
            isLoading={submitting}
            className="flex-1"
          >
            {submitting ? t('listing.media.trim.processing') : t('listing.media.trim.confirm')}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-gray-600">
          {t('listing.media.trim.description', { max: String(maxLength) })}
        </p>

        {submitting && (
          <p className="rounded-lg bg-primary-50 px-3 py-2 text-sm text-primary-700">
            {t('listing.media.trim.processingHint')}
          </p>
        )}
        {submitFailed && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {t('listing.media.trim.failed')}
          </p>
        )}

        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
          <video
            ref={videoRef}
            src={objectUrl ?? undefined}
            className="h-full w-full"
            playsInline
            onLoadedMetadata={() => seekPreview(start)}
            onTimeUpdate={handleTimeUpdate}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
          <button
            type="button"
            onClick={togglePlay}
            aria-label={t(isPlaying ? 'listing.media.trim.pause' : 'listing.media.trim.play')}
            className="absolute inset-0 flex items-center justify-center"
          >
            {!isPlaying && (
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/55 text-white">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
            )}
          </button>
          <span className="absolute bottom-2 left-2 rounded bg-black/60 px-1.5 py-0.5 text-xs font-medium tabular-nums text-white">
            {formatTime(Math.min(selectedLength, Math.max(0, previewTime - start)))} / {formatTime(selectedLength)}
          </span>
        </div>
        {/* Off-screen — feeds useFilmstrip's frame captures, never shown or played. */}
        <video ref={hiddenVideoRef} src={objectUrl ?? undefined} className="hidden" muted playsInline preload="auto" />

        <div className="flex items-center justify-between text-sm font-medium">
          <span className="text-gray-500">{formatTime(start)}</span>
          <span className={cn(outOfRange ? 'text-red-600' : 'text-gray-900')}>
            {t('listing.media.trim.selected', { seconds: String(Math.round(selectedLength)), max: String(maxLength) })}
          </span>
          <span className="text-gray-500">{formatTime(end)}</span>
        </div>

        {/* Single timeline over the clip's own filmstrip, two draggable handles — the familiar
         * video-editor trim pattern, so the user sees what they're cutting, not blind numbers. */}
        <div className={cn('px-0.5 pb-1 pt-4', submitting && 'pointer-events-none opacity-60')}>
          <div
            ref={trackRef}
            className="relative h-14 select-none overflow-hidden rounded-lg bg-gray-800"
          >
            <div className="absolute inset-0 flex">
              {framesReady
                ? frames.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element -- local blob-derived data URL, not an optimizable remote asset
                    <img key={i} src={src} alt="" draggable={false} className="h-full flex-1 object-cover" />
                  ))
                : Array.from({ length: FILMSTRIP_FRAME_COUNT }).map((_, i) => (
                    <div key={i} className="h-full flex-1 animate-pulse bg-gray-700/80" />
                  ))}
            </div>

            {/* Dim the parts of the clip that won't be kept. */}
            <div className="absolute inset-y-0 left-0 bg-black/55" style={{ width: `${startPct}%` }} />
            <div className="absolute inset-y-0 right-0 bg-black/55" style={{ width: `${100 - endPct}%` }} />
            <div
              className="pointer-events-none absolute inset-y-0 border-y-2 border-primary-500"
              style={{ left: `${startPct}%`, width: `${Math.max(0, endPct - startPct)}%` }}
            />

            {(['start', 'end'] as const).map((which) => {
              const time = which === 'start' ? start : end;
              const pct = which === 'start' ? startPct : endPct;
              return (
                <button
                  key={which}
                  type="button"
                  role="slider"
                  aria-label={t(which === 'start' ? 'listing.media.trim.start' : 'listing.media.trim.end')}
                  aria-valuemin={0}
                  aria-valuemax={Math.round(durationSeconds)}
                  aria-valuenow={Math.round(time)}
                  aria-valuetext={formatTime(time)}
                  tabIndex={0}
                  className={cn(
                    'absolute inset-y-0 flex w-4 cursor-grab touch-none items-center justify-center bg-primary-600 transition-transform active:cursor-grabbing',
                    which === 'start' ? 'rounded-l-md' : 'rounded-r-md',
                    dragging === which && 'scale-x-125',
                    'focus:outline-none focus:ring-2 focus:ring-primary-600/40',
                  )}
                  style={{ left: `${pct}%`, transform: 'translateX(-50%)' }}
                  onPointerDown={beginDrag(which)}
                  onPointerMove={onDragMove(which)}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onKeyDown={onHandleKeyDown(which)}
                >
                  <span aria-hidden="true" className="h-5 w-0.5 rounded-full bg-white/80" />
                  {dragging === which && (
                    <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-gray-900 px-1.5 py-0.5 text-xs font-medium text-white">
                      {formatTime(time)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-1.5 flex justify-between text-[11px] text-gray-400">
            <span>0:00</span>
            <span>{formatTime(durationSeconds)}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
