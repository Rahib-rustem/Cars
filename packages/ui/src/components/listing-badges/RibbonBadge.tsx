import type { ReactNode } from 'react';
import { cn } from '../../cn';

// Flat left edge, notch ("haça") cut into the right end — istifadəçi confirmed this is
// enough on its own; the folded-tail attempt on the left end didn't read well and was
// dropped ("əyri hissə yaratma, sil, bir tərəfi düz bir tərəfi də haça").
const RIBBON_CLIP_PATH = 'polygon(0% 0%, 100% 0%, 86% 50%, 100% 100%, 0% 100%)';

export interface RibbonBadgeProps {
  label: string;
  /** Background color + any extra classes — text color defaults to white. */
  className?: string;
  /** Icons + explanatory content, shown in a hover/focus panel above the badge —
   * istifadəçi: "Eləcə də Salon, oxşar məntiq" (same hover-panel treatment as
   * StarburstBadge/Sifarişlə), later: "salon logo, ünvan və xırda məlumat yaza hover
   * paneldə" — description is a ReactNode so callers can lay out a dealer name + address
   * as two lines. Omit `detail` to render the plain sticker with no panel. */
  detail?: { icons: ReactNode; description: ReactNode };
  /** See StarburstBadge's own doc on this prop — same reasoning. */
  panelAlign?: 'left' | 'right';
  /** 'md' (default) on the detail-page gallery; 'sm' on listing cards, where the ribbon
   * sits on a much smaller photo — istifadəçi: "Salon talonu böyükdür, bir az kiçildək". */
  size?: 'sm' | 'md';
}

const RIBBON_SIZE_CLASSES: Record<'sm' | 'md', string> = {
  sm: 'px-2 py-0.5 text-[9px]',
  md: 'px-5 py-1.5 text-[11px]',
};

/** Ribbon sticker, not a plain rounded pill — istifadəçi: "Salon lent ola bilər, sifarişlə
 * ulduz ola bilər". Tilted, not flat — istifadəçi: "sağa və ya sola əyilməsi olsa daha ideal
 * alınar" — reads as a corner ribbon instead of a straight label. Only the ribbon shape
 * itself tilts; the hover panel (when present) stays upright for readability. */
export function RibbonBadge({ label, className, detail, panelAlign = 'left', size = 'md' }: RibbonBadgeProps) {
  const badge = (
    <span
      className={cn(
        '-rotate-6 inline-flex items-center justify-center font-bold leading-none text-white shadow-sm',
        RIBBON_SIZE_CLASSES[size],
        className,
      )}
      style={{ clipPath: RIBBON_CLIP_PATH }}
    >
      {label}
    </span>
  );

  if (!detail) return badge;

  return (
    // pointer-events-auto — same reasoning as StarburstBadge: a caller may wrap this in a
    // pointer-events-none overlay, and without re-enabling events here the hover/focus
    // panel could never be reached by a real pointer.
    <span className="group relative inline-block pointer-events-auto" tabIndex={0}>
      {badge}
      {/* Opens upward (bottom-full), not down — same reasoning as StarburstBadge: a
          downward panel risks getting clipped by a photo container's own
          overflow-hidden/rounded corners when the badge sits near the bottom. White, not
          dark — istifadəçi: "panel qara deyil, ağ olmalıdır". Icon color is the brand
          orange, not yellow/black — istifadəçi: "iconu sarı/qara rəng olmasın". */}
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
