import type { getServerT } from '@/shared/i18n/getServerT';
import { cn } from '@/design-system';
import { ListingCardPriceRow } from './ListingCardPriceRow';

interface BuiltPriceRow {
  foreignAmount?: string | null;
  foreignCurrency?: string | null;
  foreignIsApprox?: boolean;
  primaryLabel?: string;
  isApprox?: boolean;
}

interface Props {
  priceRow: BuiltPriceRow | null | undefined;
  isApprox: boolean;
  isSold: boolean;
  t: Awaited<ReturnType<typeof getServerT>>;
  /**
   * `plain` (default): brand-coloured text — the desktop price card.
   * `tag`: white text on a solid brand "price tag" with a chamfered top-left
   *   corner, nudged up so it rides the title row — matches the mobile app's
   *   detail-screen price (`_DetailPriceRow` / `_PriceTagClipper`).
   */
  variant?: 'plain' | 'tag';
  /** Primary amount sizing — defaults per variant. */
  primaryClassName?: string;
  className?: string;
}

// Mirrors Flutter's _PriceTagClipper: the left edge runs diagonally from the
// bottom-left corner up to 14px in on the top edge.
const PRICE_TAG_CLIP = 'polygon(14px 0, 100% 0, 100% 100%, 0 100%)';

export function ListingPriceDisplay({
  priceRow,
  isApprox,
  isSold,
  t,
  variant = 'plain',
  primaryClassName,
  className,
}: Props) {
  const showTooltip = isApprox && !isSold;
  const tooltip = showTooltip ? (
    <span
      role="tooltip"
      className={cn(
        'pointer-events-none absolute bottom-full right-0 z-50 mb-1.5',
        'whitespace-nowrap rounded-md bg-slate-900 px-2 py-1',
        'text-[11px] font-medium leading-none text-white shadow-lg',
        'opacity-0 transition-opacity duration-150 group-hover/price:opacity-100 group-focus-within/price:opacity-100',
        'after:absolute after:top-full after:right-3 after:border-4',
        'after:border-transparent after:border-t-slate-900',
      )}
    >
      {t('car.price.estimated')}
    </span>
  ) : null;

  if (variant === 'tag') {
    return (
      <div
        // -translate-y-2 / translate-x-4 == Flutter's Offset(AppSpacing.md, -AppSpacing.xs):
        // the tag rides up onto the title row and bleeds toward the screen edge. max-w-full
        // keeps it inside its half — ListingCardPriceRow's scale-to-fit shrinks long digits.
        className={cn(
          'relative w-fit max-w-full -translate-y-2 translate-x-4',
          showTooltip && 'group/price',
          className,
        )}
        tabIndex={showTooltip ? 0 : undefined}
      >
        <div
          // Slightly roomier than the Flutter tag's raw padding — Inter's digits are
          // narrower than the app's Roboto, so this evens out the visual tag width.
          // `!text-white` on every descendant — ListingCardPriceRow bakes in grey
          // text/currency-glyph colours that must not show through on the brand tag.
          className="bg-primary-600 py-3 pl-6 pr-5 text-white [&_*]:!text-white"
          style={{ clipPath: PRICE_TAG_CLIP }}
        >
          <ListingCardPriceRow
            foreignAmount={priceRow?.foreignAmount}
            foreignCurrency={priceRow?.foreignCurrency}
            foreignIsApprox={priceRow?.foreignIsApprox}
            primaryLabel={priceRow?.primaryLabel ?? t('car.price.onRequest')}
            primaryClassName={cn(
              // 24px/800 == the app's headlineSmall + FontWeight.w800.
              primaryClassName ?? 'text-2xl font-extrabold leading-none',
              isSold && 'line-through decoration-white/70',
              showTooltip && 'cursor-help',
            )}
            foreignClassName="text-sm font-semibold"
            foreignSymbolClassName="text-sm"
          />
        </div>
        {tooltip}
      </div>
    );
  }

  return (
    <div
      className={cn('relative w-fit max-w-full min-w-0', showTooltip && 'group/price', className)}
      tabIndex={showTooltip ? 0 : undefined}
    >
      <ListingCardPriceRow
        foreignAmount={priceRow?.foreignAmount}
        foreignCurrency={priceRow?.foreignCurrency}
        foreignIsApprox={priceRow?.foreignIsApprox}
        primaryLabel={priceRow?.primaryLabel ?? t('car.price.onRequest')}
        primaryClassName={cn(
          primaryClassName ?? 'text-xl sm:text-2xl',
          isSold ? 'text-gray-400 line-through decoration-slate-400' : 'text-primary-600',
          showTooltip && 'cursor-help',
        )}
        foreignClassName="text-sm font-semibold sm:text-base"
        foreignSymbolClassName="text-sm sm:text-base"
      />
      {tooltip}
    </div>
  );
}
