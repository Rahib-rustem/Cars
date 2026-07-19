import { cn } from '@/design-system';

interface Props {
  title: string;
  hint: string;
  stamp: string;
  className?: string;
}

/** Full-width notice shown at the top of a sold listing detail page. */
export function SoldListingBanner({ title, hint, className }: Omit<Props, 'stamp'>) {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-white shadow-sm',
        className,
      )}
    >
      <span className="inline-flex items-center rounded-md bg-white/15 px-2.5 py-1 text-xs font-bold uppercase tracking-wide">
        {title}
      </span>
      <p className="text-sm text-white/80">{hint}</p>
    </div>
  );
}

/** Diagonal stamp overlay for gallery / hero media. */
export function SoldListingStamp({ stamp, className }: Pick<Props, 'stamp' | 'className'>) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden rounded-2xl',
        className,
      )}
      aria-hidden
    >
      <div className="absolute inset-0 bg-slate-900/40" />
      <span
        className={cn(
          'relative rotate-[-18deg] rounded-lg border-[3px] border-white/90 bg-slate-900/80 px-5 py-2',
          'text-2xl font-black uppercase tracking-[0.2em] text-white shadow-lg sm:text-3xl',
        )}
      >
        {stamp}
      </span>
    </div>
  );
}
