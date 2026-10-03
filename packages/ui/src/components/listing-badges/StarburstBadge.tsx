import type { ReactNode } from 'react';
import { cn } from '../../cn';

// Sharp 6-spike burst (16-point polygon, alternating far/near radius from center) — swapped
// in after the original 8-point version read as too soft/diffuse to register as a "star"
// (istifadəçi: "yayğın formada tam da ulduz effektini vermir"). Percentage-based so it scales
// with whatever box size the label produces — generous padding on the span below keeps the
// text itself clear of the jagged edge.
const STARBURST_CLIP_PATH =
  'polygon(100% 50%, 78% 68%, 82% 97%, 55% 82%, 32% 100%, 30% 73%, 2% 80%, 18% 55%, 0% 30%, 27% 35%, 22% 3%, 48% 22%, 68% 0%, 72% 28%, 98% 20%, 85% 42%)';

export interface StarburstBadgeProps {
  label: string;
  /** Background color + any extra classes — text color defaults to white. */
  className?: string;
  /** Icons + explanatory content, shown in a hover/focus panel above the badge —
   * istifadəçi: "Sifarişlə üzərinə hover etdikdə paneldə saat və avtomobil iconu göstərək,
   * sifarişlə gətirilir yazılsın" and later "salon logo, ünvan və xırda məlumat yaza hover
   * paneldə, həm sifarişlə həm də salon talonuna hover edəndə" — description is a ReactNode
   * (not just a string) so callers can lay out a dealer name + address as two lines, not
   * just one line of text. Omit `detail` to render the plain sticker with no panel. */
  detail?: { icons: ReactNode; description: ReactNode };
  /** Which side of the badge the panel's own edge anchors to — 'left' (default) for a badge
   * sitting near its container's left edge (panel grows rightward, into the container);
   * 'right' for a badge near the right edge (panel grows leftward instead), so the panel
   * never pushes past the container's edge and gets clipped — istifadəçi: "panel elan
   * kartının sağ və ya aşağı küncünə düşür və görüntü itir" (the card's sticker sits
   * bottom-right, so it needs 'right' — the detail-page gallery's sits bottom-left, where
   * the default already works). */
  panelAlign?: 'left' | 'right';
}

/** Sharp-pointed "burst" sticker — istifadəçi: "sifarişlə ulduz ola bilər" (the star/burst
 * shape stays reserved for Sifarişlə; Salon moved to RibbonBadge instead — see that file for
 * why). Callers only change the background color via className. */
export function StarburstBadge({ label, className, detail, panelAlign = 'left' }: StarburstBadgeProps) {
  const badge = (
    <span
      className={cn(
        'inline-flex items-center justify-center px-4 py-2 text-[11px] font-bold leading-none text-white shadow-sm',
        className,
      )}
      style={{ clipPath: STARBURST_CLIP_PATH }}
    >
      {label}
    </span>
  );

  if (!detail) return badge;

  return (
    // pointer-events-auto — callers like the detail-page gallery wrap this in a
    // pointer-events-none overlay div (so the badge doesn't block clicks on the photo
    // behind it); without re-enabling events here, hover/focus on the badge itself
    // could never fire and the panel would never be reachable by a real pointer either.
    <span className="group relative inline-block pointer-events-auto" tabIndex={0}>
      {badge}
      {/* Opens upward (bottom-full), not down — callers position this badge near the
          bottom of a photo with overflow-hidden/rounded corners, so a downward panel
          gets silently clipped and never shows at all. White, not the first dark version
          — istifadəçi: "panel qara deyil, ağ olmalıdır". Icon color is the brand orange,
          not yellow (matches the badge) or plain black/gray — istifadəçi: "avtomobil və
          saat iconu sarı/qara rəng olmasın". */}
      <span
        role="tooltip"
        className={cn(
          'pointer-events-none absolute bottom-full z-30 mb-2 flex w-56 items-start gap-2 rounded-lg border border-gray-200 bg-white p-2.5 text-xs font-medium leading-snug text-gray-800 opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus:opacity-100',
          panelAlign === 'right' ? 'right-0' : 'left-0',
        )}
      >
        <span className="flex shrink-0 items-center gap-1 text-primary-600">{detail.icons}</span>
        <span>{detail.description}</span>
      </span>
    </span>
  );
}
