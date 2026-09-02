'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../cn';
import { ArrowLeftIcon, ArrowRightIcon, ChevronLeftIcon, ChevronRightIcon, ExpandIcon, VideoIcon, XIcon } from '../icons';

export interface ListingPhotoGalleryItem {
  id: number | string;
  url: string;
  kind?: 'image' | 'video';
  /** Optional poster frame for video thumbnails */
  posterUrl?: string;
  /** Natural pixel size, known at upload time — lets the hero frame size itself
   * to the right aspect ratio on first render instead of waiting for the image
   * to actually download (see `handlePhotoLoad`, which still runs as a fallback
   * for photos predating this field). */
  width?: number;
  height?: number;
}

export interface ListingPhotoGalleryLabels {
  previous: string;
  next: string;
  openFullscreen: string;
  close: string;
  photoOf: (current: number, total: number) => string;
  thumbnails: string;
  scrollLeft: string;
  scrollRight: string;
  video: string;
}

export interface GalleryImageRenderProps {
  src: string;
  alt: string;
  className?: string;
  fill?: boolean;
  priority?: boolean;
  sizes?: string;
  loading?: 'lazy' | 'eager';
  onLoad?: (event: React.SyntheticEvent<HTMLImageElement>) => void;
}

export interface ListingPhotoGalleryProps {
  photos: ListingPhotoGalleryItem[];
  alt: string;
  labels?: ListingPhotoGalleryLabels;
  renderImage?: (props: GalleryImageRenderProps) => React.ReactNode;
  className?: string;
  overlay?: React.ReactNode;
}

/** Used only for the first paint, before the strip's real width is measured —
 * matches how many MIN_THUMB_PX-sized tiles fit the 640px-capped hero width,
 * so the common case renders at its final size immediately, no visible
 * resize jump. */
const FALLBACK_VISIBLE_THUMBS = 9;
/** Matches the inline strip's `gap-0.5` — turbo.az packs its thumbnails with
 * almost no gap, tighter than the lightbox strip's `gap-2`. */
const THUMB_GAP_PX = 2;

const DEFAULT_LABELS: ListingPhotoGalleryLabels = {
  previous: 'Previous',
  next: 'Next',
  openFullscreen: 'Open fullscreen',
  close: 'Close',
  photoOf: (current, total) => `${current} / ${total}`,
  thumbnails: 'Photo thumbnails',
  scrollLeft: 'Scroll thumbnails left',
  scrollRight: 'Scroll thumbnails right',
  video: 'Video',
};

function DefaultImage({ src, alt, className, loading, onLoad }: GalleryImageRenderProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} loading={loading} decoding="async" onLoad={onLoad} />
  );
}

function isVideoItem(item: ListingPhotoGalleryItem) {
  return item.kind === 'video';
}

/** Fallback hero box shape before the active photo's own size is known, and the clamp range for
 * it after — matches turbo.az's approach of sizing the box to each photo instead of cropping. */
const FALLBACK_BOX_RATIO = 16 / 10;
const MIN_BOX_RATIO = 0.55;
const MAX_BOX_RATIO = 2;

function clampBoxRatio(ratio: number) {
  return Math.min(Math.max(ratio, MIN_BOX_RATIO), MAX_BOX_RATIO);
}

function useAdjacentPreload(photos: ListingPhotoGalleryItem[], index: number) {
  React.useEffect(() => {
    if (photos.length <= 1) return;
    for (const offset of [-1, 1]) {
      const photo = photos[(index + offset + photos.length) % photos.length];
      if (!photo || isVideoItem(photo)) continue;
      const img = new window.Image();
      img.src = photo.url;
    }
  }, [photos, index]);
}

interface GalleryMediaProps {
  item: ListingPhotoGalleryItem;
  alt: string;
  active?: boolean;
  fill?: boolean;
  className?: string;
  priority?: boolean;
  sizes?: string;
  loading?: 'lazy' | 'eager';
  onLoad?: (event: React.SyntheticEvent<HTMLImageElement>) => void;
  renderImage: (props: GalleryImageRenderProps) => React.ReactNode;
}

function GalleryMedia({
  item,
  alt,
  active = true,
  fill,
  className,
  priority,
  sizes,
  loading,
  onLoad,
  renderImage,
}: GalleryMediaProps) {
  if (isVideoItem(item)) {
    if (!active) return null;
    return (
      <video
        key={item.url}
        src={item.url}
        poster={item.posterUrl}
        controls
        playsInline
        preload="metadata"
        className={cn(
          fill ? 'absolute inset-0 h-full w-full object-contain' : className,
        )}
      />
    );
  }

  return renderImage({
    src: item.url,
    alt,
    fill,
    className,
    priority,
    sizes,
    loading,
    onLoad,
  });
}

interface GalleryThumbnailProps {
  item: ListingPhotoGalleryItem;
  alt: string;
  videoLabel: string;
  renderImage: (props: GalleryImageRenderProps) => React.ReactNode;
}

function GalleryThumbnail({ item, alt, videoLabel, renderImage }: GalleryThumbnailProps) {
  if (isVideoItem(item)) {
    return (
      <>
        {item.posterUrl
          ? renderImage({
              src: item.posterUrl,
              alt: `${alt} ${videoLabel}`,
              className: 'h-full w-full object-cover',
              loading: 'lazy',
              sizes: '80px',
            })
          : <div className="h-full w-full bg-gray-800" />}
        <span className="absolute inset-0 flex items-center justify-center bg-black/35">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gray-900">
            <VideoIcon size={16} />
          </span>
        </span>
      </>
    );
  }

  return renderImage({
    src: item.url,
    alt,
    className: 'h-full w-full object-cover',
    loading: 'lazy',
    sizes: '80px',
  });
}

function useSwipe(onSwipeLeft: () => void, onSwipeRight: () => void, enabled: boolean) {
  const startX = React.useRef<number | null>(null);

  return {
    onTouchStart: (e: React.TouchEvent) => {
      if (!enabled) return;
      startX.current = e.touches[0]?.clientX ?? null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!enabled || startX.current === null) return;
      const endX = e.changedTouches[0]?.clientX ?? startX.current;
      const delta = endX - startX.current;
      if (Math.abs(delta) >= 48) {
        if (delta < 0) onSwipeLeft();
        else onSwipeRight();
      }
      startX.current = null;
    },
  };
}

/** Thumbnails flex to fill the strip edge to edge (matching the hero above),
 * but are bounded to a [MIN_THUMB_PX, MAX_THUMB_PX] range so neither extreme
 * looks wrong: few photos stop growing at MAX_THUMB_PX instead of stretching
 * into huge tiles, and many photos stop being handed out once the count would
 * push tiles below MIN_THUMB_PX — the rest fold into the "+N" tile instead.
 * Whatever count IS visible always flexes to fill the row exactly, no gap. */
/** Matches turbo.az's own measured minimum thumbnail width. */
const MIN_THUMB_PX = 69.33;
const MAX_THUMB_PX = 84;
/** Sanity ceiling so an extreme photo count doesn't tile forever on very wide
 * screens — in practice `useResponsiveThumbCount` almost always caps sooner. */
const MAX_VISIBLE_THUMBS = 14;

/**
 * How many thumbnails to show so the row spans edge to edge without any tile
 * dropping below MIN_THUMB_PX — the count adapts to available space, the
 * tiles themselves flex (see `flex-1` below) within a bounded size range.
 */
function useResponsiveThumbCount(
  containerRef: React.RefObject<HTMLDivElement | null>,
  enabled: boolean,
) {
  const [count, setCount] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!enabled) return;
    const container = containerRef.current;
    if (!container) return;

    const recompute = () => {
      const containerWidth = container.clientWidth;
      if (!containerWidth) return;
      const fit = Math.floor((containerWidth + THUMB_GAP_PX) / (MIN_THUMB_PX + THUMB_GAP_PX));
      setCount(Math.min(MAX_VISIBLE_THUMBS, Math.max(1, fit)));
    };

    recompute();
    const observer = new ResizeObserver(recompute);
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, enabled]);

  return count;
}

function useThumbScroll() {
  const stripRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const update = React.useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  React.useEffect(() => {
    update();
    const el = stripRef.current;
    if (!el) return;
    el.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [update]);

  const scrollBy = React.useCallback((delta: number) => {
    stripRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  }, []);

  return { stripRef, canScrollLeft, canScrollRight, scrollBy, update };
}

interface ThumbnailStripProps {
  photos: ListingPhotoGalleryItem[];
  alt: string;
  index: number;
  onSelect: (index: number) => void;
  onOverflowClick?: (index: number) => void;
  onPreview?: (index: number) => void;
  onPreviewEnd?: () => void;
  labels: ListingPhotoGalleryLabels;
  renderImage: (props: GalleryImageRenderProps) => React.ReactNode;
  variant?: 'inline' | 'lightbox';
}

function ThumbnailStrip({
  photos,
  alt,
  index,
  onSelect,
  onOverflowClick,
  onPreview,
  onPreviewEnd,
  labels,
  renderImage,
  variant = 'inline',
}: ThumbnailStripProps) {
  const { stripRef, canScrollLeft, canScrollRight, scrollBy, update } = useThumbScroll();
  const isLightbox = variant === 'lightbox';
  const measuredCount = useResponsiveThumbCount(stripRef, !isLightbox);
  const visibleCount = measuredCount ?? FALLBACK_VISIBLE_THUMBS;
  const inlineOverflow = !isLightbox && photos.length > visibleCount;
  const visibleThumbs = React.useMemo(() => {
    if (isLightbox || !inlineOverflow) {
      return photos.map((photo, photoIndex) => ({
        photo,
        photoIndex,
        extraCount: 0,
      }));
    }
    const baseCount = Math.max(1, visibleCount - 1);
    return [
      ...photos.slice(0, baseCount).map((photo, photoIndex) => ({
        photo,
        photoIndex,
        extraCount: 0,
      })),
      {
        photo: photos[baseCount],
        photoIndex: baseCount,
        extraCount: photos.length - baseCount - 1,
      },
    ];
  }, [inlineOverflow, isLightbox, photos, visibleCount]);

  React.useEffect(() => {
    if (!isLightbox) return;
    update();
    stripRef.current?.children[index]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [index, isLightbox, update, stripRef]);

  if (photos.length <= 1) return null;

  return (
    <div
      className={cn('relative', isLightbox ? 'px-11' : undefined)}
      onMouseLeave={onPreviewEnd}
    >
      {isLightbox && canScrollLeft && (
        <button
          type="button"
          aria-label={labels.scrollLeft}
          onClick={() => scrollBy(-240)}
          className={cn(
            'absolute left-0 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full shadow-sm transition',
            isLightbox
              ? 'bg-white/10 text-white hover:bg-white/20'
              : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50',
          )}
        >
          <ChevronLeftIcon size={16} />
        </button>
      )}
      {isLightbox && canScrollRight && (
        <button
          type="button"
          aria-label={labels.scrollRight}
          onClick={() => scrollBy(240)}
          className={cn(
            'absolute right-0 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full shadow-sm transition',
            isLightbox
              ? 'bg-white/10 text-white hover:bg-white/20'
              : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50',
          )}
        >
          <ChevronRightIcon size={16} />
        </button>
      )}

      <div
        ref={stripRef}
        role="tablist"
        aria-label={labels.thumbnails}
        className={cn(
          'flex py-0.5',
          isLightbox
            ? 'gap-2 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
            : 'gap-0.5 overflow-hidden',
        )}
      >
        {visibleThumbs.map(({ photo, photoIndex, extraCount }) => {
          const active = photoIndex === index;
          return (
            <button
              key={photo.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={
                // Must contain the visible "+N" overflow text — an accessible name that
                // doesn't include it trips Lighthouse's label-content-name-mismatch audit.
                !isLightbox && extraCount > 0
                  ? `+${extraCount} ${alt}`
                  : isVideoItem(photo)
                    ? `${alt} ${labels.video}`
                    : `${alt} ${photoIndex + 1}`
              }
              onClick={() => {
                if (!isLightbox && extraCount > 0) {
                  onOverflowClick?.(photoIndex);
                  return;
                }
                onSelect(photoIndex);
              }}
              onMouseEnter={() => onPreview?.(photoIndex)}
              onFocus={() => onPreview?.(photoIndex)}
              className={cn(
                'relative transition focus:outline-none focus-visible:outline-none',
                isLightbox
                  ? cn(
                      'shrink-0 rounded-lg p-[3px]',
                      active ? 'bg-white' : 'bg-transparent opacity-55 hover:opacity-100 focus-visible:opacity-100',
                    )
                  : cn(
                      'min-w-0 flex-1',
                      active ? 'opacity-100' : 'opacity-70 hover:opacity-100 focus-visible:opacity-100',
                    ),
              )}
              style={!isLightbox ? { maxWidth: MAX_THUMB_PX } : undefined}
            >
              <span
                className={cn(
                  'relative block overflow-hidden',
                  isLightbox
                    ? 'h-14 w-14 rounded-[5px] sm:h-16 sm:w-16'
                    : 'h-12 w-full rounded-lg sm:h-14',
                )}
              >
                <GalleryThumbnail
                  item={photo}
                  alt={alt}
                  videoLabel={labels.video}
                  renderImage={renderImage}
                />
                {!isLightbox && extraCount > 0 ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-sm font-semibold text-white">
                    +{extraCount}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface LightboxProps {
  open: boolean;
  onClose: () => void;
  photos: ListingPhotoGalleryItem[];
  alt: string;
  index: number;
  onIndexChange: (index: number) => void;
  labels: ListingPhotoGalleryLabels;
  renderImage: (props: GalleryImageRenderProps) => React.ReactNode;
}

function GalleryLightbox({
  open,
  onClose,
  photos,
  alt,
  index,
  onIndexChange,
  labels,
  renderImage,
}: LightboxProps) {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const showControls = photos.length > 1;
  const active = photos[index];

  const goPrev = React.useCallback(() => {
    onIndexChange((index - 1 + photos.length) % photos.length);
  }, [index, onIndexChange, photos.length]);

  const goNext = React.useCallback(() => {
    onIndexChange((index + 1) % photos.length);
  }, [index, onIndexChange, photos.length]);

  const swipe = useSwipe(goNext, goPrev, showControls);

  React.useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    }

    document.addEventListener('keydown', onKeyDown);
    panelRef.current?.querySelector<HTMLElement>('button[data-lightbox-close]')?.focus();

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, onClose, goPrev, goNext]);

  if (!open || !active || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={labels.openFullscreen}
      className="fixed inset-0 z-[100] flex flex-col bg-black/95"
      {...swipe}
    >
      <div className="flex shrink-0 items-center justify-between px-4 py-3 text-white">
        <p className="text-sm font-medium tabular-nums" aria-live="polite">
          {labels.photoOf(index + 1, photos.length)}
        </p>
        <button
          type="button"
          data-lightbox-close
          onClick={onClose}
          aria-label={labels.close}
          className="rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <XIcon size={22} />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        {!isVideoItem(active) && (
          <div aria-hidden className="absolute inset-0">
            <GalleryMedia
              item={active}
              alt=""
              active
              fill
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-3xl"
              loading="eager"
              renderImage={renderImage}
            />
          </div>
        )}
        <GalleryMedia
          item={active}
          alt={`${alt} — ${index + 1}`}
          active
          className="relative mx-auto h-full max-h-[calc(100dvh-11rem)] w-full object-contain px-4"
          loading="eager"
          priority
          renderImage={renderImage}
        />

        {showControls && (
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

      {showControls && (
        <div className="shrink-0 px-4 pb-4 pt-2">
          <ThumbnailStrip
            photos={photos}
            alt={alt}
            index={index}
            onSelect={onIndexChange}
            onOverflowClick={onIndexChange}
            onPreview={onIndexChange}
            onPreviewEnd={() => onIndexChange(index)}
            labels={labels}
            renderImage={renderImage}
            variant="lightbox"
          />
        </div>
      )}
    </div>,
    document.body,
  );
}

export function ListingPhotoGallery({
  photos,
  alt,
  labels: labelsProp,
  renderImage = DefaultImage,
  className,
  overlay,
}: ListingPhotoGalleryProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [index, setIndex] = React.useState(0);
  const [previewIndex, setPreviewIndex] = React.useState<number | null>(null);
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const galleryRef = React.useRef<HTMLDivElement>(null);

  const lastIndex = photos.length - 1;
  const displayIndex = previewIndex ?? index;
  const active = photos[displayIndex];
  const showControls = photos.length > 1;

  const [photoRatios, setPhotoRatios] = React.useState<Record<string | number, number>>({});
  const handlePhotoLoad = React.useCallback(
    (photoId: string | number, event: React.SyntheticEvent<HTMLImageElement>) => {
      const img = event.currentTarget;
      if (!img.naturalWidth || !img.naturalHeight) return;
      const ratio = img.naturalWidth / img.naturalHeight;
      setPhotoRatios((prev) => (prev[photoId] === ratio ? prev : { ...prev, [photoId]: ratio }));
    },
    [],
  );
  const serverRatio =
    active?.width && active?.height ? active.width / active.height : undefined;
  const activeBoxRatio = clampBoxRatio(photoRatios[active?.id] ?? serverRatio ?? FALLBACK_BOX_RATIO);

  const goTo = React.useCallback(
    (next: number) => {
      if (!photos.length) return;
      setPreviewIndex(null);
      setIndex((next + photos.length) % photos.length);
    },
    [photos.length],
  );

  const goPrev = React.useCallback(() => goTo(index - 1), [goTo, index]);
  const goNext = React.useCallback(() => goTo(index + 1), [goTo, index]);
  const swipe = useSwipe(goNext, goPrev, showControls);

  useAdjacentPreload(photos, displayIndex);

  React.useEffect(() => {
    if (index > lastIndex) setIndex(Math.max(0, lastIndex));
  }, [index, lastIndex]);

  React.useEffect(() => {
    if (previewIndex != null && previewIndex > lastIndex) {
      setPreviewIndex(null);
    }
  }, [lastIndex, previewIndex]);

  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (lightboxOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const focusedInGallery = galleryRef.current?.contains(document.activeElement);
      if (!hovered && !focusedInGallery) return;
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goPrev, goNext, lightboxOpen, hovered]);

  if (!active) return null;

  return (
    <>
      <div
        ref={galleryRef}
        className={cn('space-y-3', className)}
        role="region"
        aria-roledescription="carousel"
        aria-label={alt}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* Shared width cap (typical-photo 3:2) for BOTH the hero frame and the thumbnail
            strip below it, so the strip always matches the photo's actual width instead of
            stretching to the full column — matches turbo.az. */}
        <div
          className="space-y-3"
          style={{
            ['--hero-h' as string]: 'clamp(320px, 34vw, 480px)',
            width: 'min(100%, calc(var(--hero-h) * 1.5), 640px)',
          }}
        >
        <div className="group relative" {...swipe}>
          {/* Outer frame: fixed height — full width of the shared-cap wrapper above.
              Arrows/counter/expand pin to ITS edges so they never move between photos. */}
          <div
            className="relative isolate w-full overflow-hidden rounded-2xl bg-gray-100"
            style={{ height: 'var(--hero-h)' }}
          >
            {photos.map((photo, photoIndex) =>
              isVideoItem(photo) ? null : (
                <div
                  key={`backdrop-${photo.id}`}
                  aria-hidden
                  className={cn(
                    'absolute inset-0 overflow-hidden transition-opacity duration-300 motion-reduce:transition-none',
                    photoIndex === displayIndex ? 'opacity-100' : 'opacity-0',
                  )}
                >
                  <GalleryMedia
                    item={photo}
                    alt=""
                    active={photoIndex === displayIndex}
                    fill
                    className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-2xl"
                    sizes="(max-width: 1024px) 100vw, 66vw"
                    loading={photoIndex === 0 ? 'eager' : 'lazy'}
                    renderImage={renderImage}
                  />
                </div>
              ),
            )}

            {/* Inner frame: centered, sized to the active photo's own aspect ratio (clamped) so
                a portrait photo gets a narrower box instead of shrinking to a sliver inside a
                fixed-wide one — matches how turbo.az sizes its own hero frame per photo. */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="relative h-full w-fit max-w-full overflow-hidden transition-[aspect-ratio] duration-200"
                style={{ aspectRatio: activeBoxRatio }}
              >
                {photos.map((photo, photoIndex) => (
                  <div
                    key={photo.id}
                    aria-hidden={photoIndex !== displayIndex}
                    className={cn(
                      'absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none',
                      photoIndex === displayIndex ? 'opacity-100' : 'pointer-events-none opacity-0',
                    )}
                  >
                    <GalleryMedia
                      item={photo}
                      alt={`${alt} — ${photoIndex + 1}`}
                      active={photoIndex === displayIndex}
                      fill
                      className="absolute inset-0 h-full w-full object-cover"
                      priority={photoIndex === 0}
                      sizes="(max-width: 1024px) 100vw, 66vw"
                      loading={photoIndex === 0 ? 'eager' : 'lazy'}
                      onLoad={(e) => handlePhotoLoad(photo.id, e)}
                      renderImage={renderImage}
                    />
                  </div>
                ))}
              </div>
            </div>

            {!isVideoItem(active) && (
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={labels.openFullscreen}
                className="absolute inset-0 z-[1] cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/90"
              />
            )}

            {showControls && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goPrev();
                  }}
                  aria-label={labels.previous}
                  className="absolute left-3 top-1/2 z-[2] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-100 backdrop-blur-sm transition before:absolute before:-inset-0.5 before:content-[''] hover:bg-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                >
                  <ArrowLeftIcon size={20} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goNext();
                  }}
                  aria-label={labels.next}
                  className="absolute right-3 top-1/2 z-[2] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white opacity-100 backdrop-blur-sm transition before:absolute before:-inset-0.5 before:content-[''] hover:bg-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                >
                  <ArrowRightIcon size={20} />
                </button>
                <span
                  className="pointer-events-none absolute bottom-3 right-3 z-[2] rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium tabular-nums text-white backdrop-blur-sm"
                  aria-live="polite"
                >
                  {labels.photoOf(displayIndex + 1, photos.length)}
                </span>
              </>
            )}

            {overlay}

            {!overlay && (
              <span className="pointer-events-none absolute bottom-3 left-3 z-[2] hidden rounded-full bg-black/45 p-2 text-white backdrop-blur-sm sm:inline-flex">
                {isVideoItem(active) ? <VideoIcon size={16} /> : <ExpandIcon size={16} />}
              </span>
            )}
          </div>
        </div>

        {showControls && (
          <ThumbnailStrip
            photos={photos}
            alt={alt}
            index={displayIndex}
            onSelect={setIndex}
            onOverflowClick={(photoIndex) => {
              setPreviewIndex(null);
              setIndex(photoIndex);
              setLightboxOpen(true);
            }}
            onPreview={setPreviewIndex}
            onPreviewEnd={() => setPreviewIndex(null)}
            labels={labels}
            renderImage={renderImage}
          />
        )}
        </div>
      </div>

      <GalleryLightbox
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        photos={photos}
        alt={alt}
        index={index}
        onIndexChange={setIndex}
        labels={labels}
        renderImage={renderImage}
      />
    </>
  );
}
