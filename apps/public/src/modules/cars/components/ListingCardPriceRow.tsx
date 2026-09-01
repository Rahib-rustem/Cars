import { cn } from '@/design-system';

interface ListingCardPriceRowProps {
  foreignLabel: string | null;
  primaryLabel: string;
  /** Card default — detail passes larger primary styles */
  primaryClassName?: string;
  foreignClassName?: string;
}

/** Foreign currency left, AZN (or single price) right — matches mobile app listing cards. */
export function ListingCardPriceRow({
  foreignLabel,
  primaryLabel,
  primaryClassName,
  foreignClassName,
}: ListingCardPriceRowProps) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-2">
      {foreignLabel ? (
        <p
          className={cn(
            'min-w-0 flex-1 truncate text-xs font-medium tabular-nums leading-tight text-gray-500',
            foreignClassName,
          )}
        >
          {foreignLabel}
        </p>
      ) : (
        <span className="min-w-0 flex-1" aria-hidden />
      )}
      <p
        className={cn(
          'max-w-[62%] shrink-0 truncate text-right text-base font-bold tabular-nums leading-tight text-gray-900',
          primaryClassName,
        )}
      >
        {primaryLabel}
      </p>
    </div>
  );
}
