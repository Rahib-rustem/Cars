import { EyeIcon } from '@cars/ui/icons';
import { cn } from '@/design-system';

/** Shared by the mobile photo overlays (views/date + listing meta) so both pills
 * stay the same height, padding, and type size. */
export const GALLERY_OVERLAY_PILL =
  'items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm';

/**
 * View count + posted date, overlaid at the top-left of the gallery as one pill —
 * styled after the mobile app's own gallery overlay, but this is a purely visual
 * resemblance: no code or behavior is shared between the two, separate codebases.
 *
 * Mobile web (below `lg:`) ONLY — desktop/laptop uses `ListingMetaRow` on the
 * photo instead, with the full "N baxış · Yayımlanıb: …" labels. The two must
 * never both render, and neither may affect the other.
 */
export function GalleryMetaOverlay({
  viewCount,
  postedAt,
}: {
  viewCount: number | null | undefined;
  postedAt: string | null;
}) {
  if (viewCount == null && !postedAt) return null;
  return (
    <div className={cn('absolute left-2 top-2 z-20 hidden max-lg:flex', GALLERY_OVERLAY_PILL)}>
      {viewCount != null && (
        <span className="flex items-center gap-1">
          <EyeIcon size={13} className="shrink-0" />
          {viewCount}
        </span>
      )}
      {viewCount != null && postedAt && <span aria-hidden className="text-white/60">·</span>}
      {postedAt && <span>{postedAt}</span>}
    </div>
  );
}

/**
 * Same view count + posted date as the old under-title row, including the full
 * labels ("N baxış", "Yayımlanıb: …"). Desktop only — pinned to the photo's
 * top-right so it sits on the image without changing mobile.
 */
export function ListingMetaRow({
  viewsText,
  postedAt,
  className,
}: {
  viewsText: string | null;
  postedAt: string | null;
  className?: string;
}) {
  if (!viewsText && !postedAt) return null;
  return (
    <div
      className={cn(
        'absolute right-2 top-2 z-20 hidden lg:flex',
        GALLERY_OVERLAY_PILL,
        className,
      )}
    >
      {viewsText && (
        <span className="flex items-center gap-1">
          <EyeIcon size={13} className="shrink-0" />
          {viewsText}
        </span>
      )}
      {viewsText && postedAt && <span aria-hidden className="text-white/60">·</span>}
      {postedAt && <span>{postedAt}</span>}
    </div>
  );
}
