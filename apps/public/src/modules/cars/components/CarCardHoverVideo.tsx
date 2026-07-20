'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/design-system';

/** Seconds per preview “episode” — short clips, not the full video. */
const EPISODE_SEC = 1.75;

/** Relative seek points across the video (cycled on hover). */
const EPISODE_OFFSETS = [0, 0.22, 0.45, 0.68, 0.88] as const;

function episodeStarts(duration: number): number[] {
  if (!Number.isFinite(duration) || duration <= 0) return [0];
  const room = Math.max(0, duration - EPISODE_SEC);
  return EPISODE_OFFSETS.map((f) => Math.min(f * duration, room));
}

interface CarCardHoverVideoProps {
  src: string;
  active: boolean;
  className?: string;
}

/**
 * Muted hover preview: plays short episodes from different parts of the listing video.
 * Video src loads only after first hover to avoid wasting bandwidth on the grid.
 */
export function CarCardHoverVideo({ src, active, className }: CarCardHoverVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const episodeIdx = useRef(0);
  const startsRef = useRef<number[]>([0]);
  const [ready, setReady] = useState(false);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (active) setArmed(true);
  }, [active]);

  const playEpisode = useCallback((index: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    const starts = startsRef.current;
    const i = ((index % starts.length) + starts.length) % starts.length;
    episodeIdx.current = i;
    const start = starts[i] ?? 0;
    try {
      video.currentTime = start;
    } catch {
      /* ignore seek errors mid-load */
    }
    void video.play().catch(() => {
      /* autoplay policies / aborted play */
    });
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !armed) return;

    const onMeta = () => {
      startsRef.current = episodeStarts(video.duration);
      setReady(true);
      if (active) playEpisode(0);
    };

    if (video.readyState >= 1) onMeta();
    else video.addEventListener('loadedmetadata', onMeta);

    return () => video.removeEventListener('loadedmetadata', onMeta);
  }, [armed, src, active, playEpisode]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !armed) return;

    if (!active) {
      video.pause();
      episodeIdx.current = 0;
      try {
        video.currentTime = 0;
      } catch {
        /* ignore */
      }
      return;
    }

    if (ready) playEpisode(0);

    const onTimeUpdate = () => {
      const starts = startsRef.current;
      const start = starts[episodeIdx.current] ?? 0;
      if (video.currentTime >= start + EPISODE_SEC - 0.05) {
        playEpisode(episodeIdx.current + 1);
      }
    };

    video.addEventListener('timeupdate', onTimeUpdate);
    return () => video.removeEventListener('timeupdate', onTimeUpdate);
  }, [active, armed, ready, playEpisode]);

  if (!armed) return null;

  return (
    <video
      ref={videoRef}
      src={src}
      muted
      playsInline
      loop={false}
      preload="metadata"
      className={cn(
        'absolute inset-0 h-full w-full object-cover transition-opacity duration-200',
        active && ready ? 'opacity-100' : 'opacity-0',
        className,
      )}
      aria-hidden
    />
  );
}
