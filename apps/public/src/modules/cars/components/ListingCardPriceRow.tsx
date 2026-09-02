'use client';

import { listingCardCurrencySymbol } from '@cars/shared';
import { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/design-system';

interface ListingCardPriceRowProps {
  foreignAmount?: string | null;
  foreignCurrency?: string | null;
  foreignIsApprox?: boolean;
  primaryLabel: string;
  primaryClassName?: string;
  foreignClassName?: string;
  foreignSymbolClassName?: string;
}

function ForeignCurrencyGlyph({
  currency,
  className,
}: {
  currency: string;
  className?: string;
}) {
  const code = currency.toUpperCase();
  const symbol = listingCardCurrencySymbol(code);
  return (
    <span
      title={code}
      aria-label={code}
      className={cn(
        'shrink-0 cursor-help font-semibold leading-none text-gray-500',
        className,
      )}
    >
      {symbol}
    </span>
  );
}

function ForeignLine({
  foreignAmount,
  foreignCurrency,
  foreignIsApprox,
  foreignClassName,
  foreignSymbolClassName,
}: Pick<
  ListingCardPriceRowProps,
  | 'foreignAmount'
  | 'foreignCurrency'
  | 'foreignIsApprox'
  | 'foreignClassName'
  | 'foreignSymbolClassName'
>) {
  if (!foreignAmount || !foreignCurrency) return null;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-baseline gap-0.5 whitespace-nowrap text-[11px] font-medium tabular-nums leading-tight text-gray-500',
        foreignClassName,
      )}
    >
      {foreignIsApprox ? <span>≈</span> : null}
      <span>{foreignAmount}</span>
      <ForeignCurrencyGlyph
        currency={foreignCurrency}
        className={foreignSymbolClassName}
      />
    </span>
  );
}

/** Scales the full price down to fit — never truncates with ellipsis. */
function ScaleToFitPrice({ children }: { children: React.ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const update = () => {
      const available = outer.clientWidth;
      const needed = inner.scrollWidth;
      setScale(needed > 0 && available > 0 ? Math.min(1, available / needed) : 1);
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(update);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [children]);

  return (
    <div ref={outerRef} className="max-w-full self-start">
      <div
        ref={innerRef}
        className="inline-flex w-max origin-left whitespace-nowrap"
        style={{ transform: scale < 1 ? `scale(${scale})` : undefined }}
      >
        {children}
      </div>
    </div>
  );
}

/** AZN large on top; foreign currency small below — grouped left, no ellipsis. */
export function ListingCardPriceRow({
  foreignAmount,
  foreignCurrency,
  foreignIsApprox = false,
  primaryLabel,
  primaryClassName,
  foreignClassName,
  foreignSymbolClassName,
}: ListingCardPriceRowProps) {
  const showForeign = Boolean(foreignAmount && foreignCurrency);

  if (!showForeign) {
    return (
      <ScaleToFitPrice>
        <p
          className={cn(
            'text-base font-bold tabular-nums leading-tight text-gray-900',
            primaryClassName,
          )}
        >
          {primaryLabel}
        </p>
      </ScaleToFitPrice>
    );
  }

  return (
    <ScaleToFitPrice>
      <div className="flex w-fit flex-col items-start gap-0.5">
        <p
          className={cn(
            'text-base font-bold tabular-nums leading-tight text-gray-900',
            primaryClassName,
          )}
        >
          {primaryLabel}
        </p>
        <ForeignLine
          foreignAmount={foreignAmount}
          foreignCurrency={foreignCurrency}
          foreignIsApprox={foreignIsApprox}
          foreignClassName={foreignClassName}
          foreignSymbolClassName={foreignSymbolClassName}
        />
      </div>
    </ScaleToFitPrice>
  );
}
