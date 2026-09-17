import { EyeIcon } from '@cars/ui/icons';
import { cn } from '@/design-system';

/** Pill treatment for the photo's views/date overlay. */
export const GALLERY_OVERLAY_PILL =
  'items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm';

/**
 * Same view count + posted date as the old under-title row, including the full
 * labels ("N baxış", "Yayımlanıb: …"). Desktop only — pinned to the photo's
 * top-left, opposite the favorite control.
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
        'absolute left-2 top-2 z-20 hidden lg:flex',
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
