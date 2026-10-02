'use client';

import { cn } from '@/design-system';

interface Props {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** Solid circle background + hover/active shades, e.g. "bg-primary-600
   * hover:bg-primary-700 active:bg-primary-800". Defaults to the brand
   * orange (Zəng et); Mesaj passes its own emerald green (matching the
   * Barter mümkündür badge's bg-emerald-500 — istifadəçi: "misal üçün
   * mesaj buttonun bg rəngi [Barter nişanının rəngi kimi]"). */
  colorClassName?: string;
}

const DEFAULT_COLOR = 'bg-primary-600 hover:bg-primary-700 active:bg-primary-800';

/** Circular icon action button with its label below (outside the circle) for the listing
 * detail's fixed contact bar (Zəng et / Mesaj) — istifadəçi: "dairəvi olsa daha yaxşı
 * görünər". The label always sits on the bar's own background in one neutral dark color,
 * not inside the button's own fill — pairing a light label with a solid-color circle was
 * what made an earlier version hard to read (istifadəçi: "button fon rəngi və color rəngi
 * uyğunlaşmır və oxunaqsız alınır"). Both buttons are solid circles now, distinguished by
 * color alone (originally Zəng et narıncı, Mesaj göy per an istifadəçi reference; Mesaj
 * later moved to emerald — see colorClassName below). Mirrors mobile's
 * ContactBarActionButton. */
export function ContactBarActionButton({ icon, label, onClick, disabled, colorClassName }: Props) {
  const tapTarget = "relative before:absolute before:-inset-0.5 before:content-['']";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex shrink-0 flex-col items-center gap-1 disabled:opacity-60"
    >
      <span
        className={cn(
          tapTarget,
          'flex h-12 w-12 items-center justify-center rounded-full text-white shadow-sm transition-colors',
          colorClassName ?? DEFAULT_COLOR,
        )}
      >
        {icon}
      </span>
      <span className="text-[11px] font-semibold leading-none text-gray-900">{label}</span>
    </button>
  );
}
