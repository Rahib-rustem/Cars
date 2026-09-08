import { cn } from '@/design-system';
import { ListingImage } from '@/shared/components/ListingImage';
import { CarIcon } from '@cars/ui/icons';

/** First letter/digit of the name, upper-cased with Azerbaijani rules ("i" → "İ"). */
export function dealerInitial(name: string): string {
  const ch = name.trim().match(/[\p{L}\p{N}]/u)?.[0] ?? '?';
  return ch.toLocaleUpperCase('az');
}

/** Stable soft background for the initial fallback, derived from the name. */
function initialTone(name: string): string {
  const tones = [
    'bg-rose-100 text-rose-700',
    'bg-amber-100 text-amber-700',
    'bg-emerald-100 text-emerald-700',
    'bg-sky-100 text-sky-700',
    'bg-violet-100 text-violet-700',
    'bg-slate-200 text-slate-700',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return tones[Math.abs(hash) % tones.length];
}

interface DealerLogoProps {
  url?: string | null;
  name: string;
  /** Tailwind sizing utilities (e.g. "h-16 w-16 rounded-xl text-xl"). */
  className?: string;
  sizes?: string;
}

/**
 * Salon/dealer logo with a default car-glyph fallback (§6.3) — a real logo is optional on
 * the single-step application, so every list/detail surface needs a graceful empty state.
 */
export function DealerLogo({ url, name, className, sizes = '64px' }: DealerLogoProps) {
  if (url) {
    return (
      <div className={cn('relative overflow-hidden bg-white', className)}>
        <ListingImage src={url} alt={name} fill className="object-contain p-[2%]" sizes={sizes} />
      </div>
    );
  }
  return (
    <div
      className={cn('flex items-center justify-center', initialTone(name), className)}
      aria-label={name}
      role="img"
    >
      <CarIcon className="h-[55%] w-[55%]" strokeWidth={1.75} />
    </div>
  );
}

/**
 * Cover strip fallback — when there is no cover photo, show the salon name as text on a
 * soft ground instead of an empty gradient.
 */
export function DealerCoverFallback({ name, className }: { name: string; className?: string }) {
  return (
    <div
      className={cn(
        'flex items-center justify-center bg-gradient-to-br from-slate-100 via-slate-200 to-slate-100 px-6 text-center',
        className,
      )}
      aria-hidden
    >
      <span className="line-clamp-2 text-sm font-semibold text-slate-500">{name}</span>
    </div>
  );
}
