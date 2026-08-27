'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ElementType, type ReactNode } from 'react';
import { cn } from '../cn';
import { Button } from './Button';
import { HomeIcon } from './icons';

export interface BreadcrumbItem {
  /** Visible label */
  label: string;
  /**
   * Destination for this crumb. When the last item is the current page it renders as
   * text, but its `href` is still kept for JSON-LD / absolute URL builders.
   */
  href?: string;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  /** Accessible name for the nav landmark */
  ariaLabel: string;
  className?: string;
  /**
   * Link component (e.g. Next.js `Link`). Receives `href` + `className` + children.
   * Defaults to a plain `<a>`.
   */
  linkComponent?: ElementType;
  /** Show a small home icon on the first crumb when it has an href (default true). */
  showHomeIcon?: boolean;
  /**
   * Whether the last crumb is the current page (default true).
   * Set to false when the trail ends on a parent category instead of the page
   * itself (listing detail ends at the model hub) — the last crumb then stays a
   * real link and no crumb claims `aria-current="page"`.
   */
  lastIsCurrent?: boolean;
  /** Accessible label for the truncated make/model control, shown only when collapsed. */
  moreLabel?: string;
}

/** Matches listing-detail `lg` — below this the trail shares the row with the listing ID. */
const MOBILE_QUERY = '(max-width: 1023px)';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type VisibleEntry =
  | { kind: 'item'; item: BreadcrumbItem; originalIndex: number }
  | { kind: 'truncated'; item: BreadcrumbItem; originalIndex: number };

/**
 * Which middle crumb (make / model) shrinks to fit. First and last crumbs stay full.
 * `a` = truncate items[1] (make), `b` = truncate items[2] (model).
 */
type BreadcrumbHide = 'none' | 'a' | 'b';

function readIsMobile(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia(MOBILE_QUERY).matches;
}

function longerMiddle(items: BreadcrumbItem[]): 'a' | 'b' {
  const makeLen = items[1]?.label.length ?? 0;
  const modelLen = items[2]?.label.length ?? 0;
  return modelLen >= makeLen ? 'b' : 'a';
}

function defaultHide(items: BreadcrumbItem[], mobile: boolean): BreadcrumbHide {
  if (!mobile || items.length < 3) return 'none';
  if (items.length === 3) return 'none';
  return longerMiddle(items);
}

function visibleBreadcrumbEntries(
  items: BreadcrumbItem[],
  hide: BreadcrumbHide,
): VisibleEntry[] {
  if (items.length === 0) return [];
  if (hide === 'none' || items.length < 3) {
    return items.map((item, originalIndex) => ({ kind: 'item' as const, item, originalIndex }));
  }

  const last = items.length - 1;
  const entries: VisibleEntry[] = [{ kind: 'item', item: items[0]!, originalIndex: 0 }];

  if (items.length === 3) {
    entries.push({ kind: 'truncated', item: items[1]!, originalIndex: 1 });
    entries.push({ kind: 'item', item: items[last]!, originalIndex: last });
    return entries;
  }

  const make = items[1]!;
  const model = items[2]!;
  if (hide === 'a') {
    entries.push({ kind: 'truncated', item: make, originalIndex: 1 });
    entries.push({ kind: 'item', item: model, originalIndex: 2 });
  } else {
    entries.push({ kind: 'item', item: make, originalIndex: 1 });
    entries.push({ kind: 'truncated', item: model, originalIndex: 2 });
  }
  entries.push({ kind: 'item', item: items[last]!, originalIndex: last });
  return entries;
}

function BreadcrumbChevron() {
  return (
    <span
      className="mx-1.5 shrink-0 select-none text-sm font-semibold leading-none text-gray-800"
      aria-hidden
    >
      ›
    </span>
  );
}

/**
 * On narrow viewports the last crumb (year) always stays in full. Make / model
 * shrink first, keeping a readable prefix. If a long model still leaves no room
 * for the other middle crumb's prefix, the catalog crumb ("Avtomobillər") may
 * shrink a little too. Tapping the truncated crumb swaps which middle label
 * gets the leftover space.
 */
export function Breadcrumbs({
  items,
  ariaLabel,
  className,
  linkComponent,
  showHomeIcon = true,
  lastIsCurrent = true,
  moreLabel = 'Show hidden breadcrumbs',
}: BreadcrumbsProps) {
  const olRef = useRef<HTMLOListElement>(null);
  const measureRef = useRef<HTMLOListElement>(null);
  const [isMobile, setIsMobile] = useState(readIsMobile);
  const [hide, setHide] = useState<BreadcrumbHide>(() => defaultHide(items, readIsMobile()));
  const trailKey = items.map((item) => `${item.label}\0${item.href ?? ''}`).join('\n');
  const [measuredTrail, setMeasuredTrail] = useState(trailKey);
  if (measuredTrail !== trailKey) {
    setMeasuredTrail(trailKey);
    setHide(defaultHide(items, isMobile));
  }

  useIsomorphicLayoutEffect(() => {
    const visible = olRef.current;
    const full = measureRef.current;
    if (!visible) return;

    const mq = typeof window.matchMedia === 'function' ? window.matchMedia(MOBILE_QUERY) : null;
    const check = () => {
      const mobile = Boolean(mq?.matches);
      setIsMobile(mobile);
      if (!mobile) {
        setHide('none');
        return;
      }
      if (!full) return;
      const fitsFull = full.scrollWidth <= full.clientWidth + 1;
      if (fitsFull) {
        setHide('none');
        return;
      }
      setHide((current) => {
        if (current === 'none') return items.length >= 4 ? longerMiddle(items) : 'a';
        return current;
      });
    };
    check();
    const raf = requestAnimationFrame(check);
    mq?.addEventListener('change', check);

    if (typeof ResizeObserver === 'undefined') {
      return () => {
        cancelAnimationFrame(raf);
        mq?.removeEventListener('change', check);
      };
    }
    const observer = new ResizeObserver(check);
    observer.observe(visible);
    if (full) observer.observe(full);
    return () => {
      cancelAnimationFrame(raf);
      mq?.removeEventListener('change', check);
      observer.disconnect();
    };
  }, [items]);

  if (items.length === 0) return null;

  const LinkTag = (linkComponent ?? 'a') as ElementType;
  const entries = visibleBreadcrumbEntries(items, hide);

  function swapTruncated() {
    setHide((current) => {
      if (items.length < 4) return current;
      if (current === 'a') return 'b';
      if (current === 'b') return 'a';
      return current;
    });
  }

  /**
   * Floor for a truncated label: two letters plus an ellipsis (`Av…`, `Fo…`).
   * `ch` tracks the font, so this stays readable at text-sm.
   */
  const PREFIX_FLOOR = 'min-w-[4ch]';
  /** Same floor plus the leading `›` (mx-1.5 + glyph) so the letters are not eaten. */
  const PREFIX_FLOOR_AFTER_CHEVRON = 'min-w-[calc(4ch+1.25rem)]';

  type CrumbSlot = 'fixed' | 'catalog' | 'middle' | 'fill';

  function crumbInner(
    item: BreadcrumbItem,
    originalIndex: number,
    slot: CrumbSlot,
  ): ReactNode {
    const isLast = originalIndex === items.length - 1;
    const isFirst = originalIndex === 0;
    const isCurrentPage = isLast && lastIsCurrent;
    const showLink = Boolean(item.href) && !isCurrentPage;
    const stretch = slot === 'fill' || slot === 'catalog' || slot === 'middle';

    if (showLink) {
      return (
        <LinkTag
          href={item.href!}
          title={item.label}
          className={cn(
            'relative inline-flex min-w-0 items-center gap-1 truncate rounded-md',
            'text-gray-500 transition-colors hover:text-primary-600',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-1',
            stretch
              ? cn('w-full max-w-full', PREFIX_FLOOR)
              : slot === 'fixed'
                ? ''
                : 'max-w-[9rem] lg:max-w-[16rem]',
            "before:absolute before:-inset-y-3 before:inset-x-0 before:content-['']",
          )}
        >
          {isFirst && showHomeIcon ? (
            <HomeIcon size={14} className="shrink-0 text-gray-400" aria-hidden />
          ) : null}
          <span className="truncate">{item.label}</span>
        </LinkTag>
      );
    }

    return (
      <span
        className={cn(
          'inline-flex min-w-0 items-center gap-1 truncate font-medium text-gray-900',
          stretch ? cn('max-w-full', PREFIX_FLOOR) : 'max-w-[14rem] lg:max-w-md',
        )}
        aria-current={isCurrentPage ? 'page' : undefined}
        title={item.label}
      >
        {isFirst && showHomeIcon && !item.href ? (
          <HomeIcon size={14} className="shrink-0 text-gray-400" aria-hidden />
        ) : null}
        <span className="truncate">{item.label}</span>
      </span>
    );
  }

  function slotClass(slot: CrumbSlot): string {
    // Default: truncated make/model fills leftover (`flex-1`). After a tap we
    // have swapped away from `longerMiddle`, so the revealed (longer) word must
    // keep its natural width — `flex-1` with a 0% basis leaves it the same size
    // and catalog shrinks instead, which looks like a no-op.
    // Tied to "swapped", not `hide === 'a'`: when the make is the longer label,
    // default hide is already `'a'`.
    const revealingLong =
      hide !== 'none' && items.length >= 4 && hide !== longerMiddle(items);
    switch (slot) {
      case 'fill':
        return revealingLong
          ? cn(PREFIX_FLOOR_AFTER_CHEVRON, 'max-w-max shrink-0 overflow-hidden')
          : cn(PREFIX_FLOOR_AFTER_CHEVRON, 'flex-1 overflow-hidden');
      case 'catalog':
        return revealingLong
          ? cn(PREFIX_FLOOR, 'max-w-max shrink-[4] overflow-hidden')
          : cn(PREFIX_FLOOR, 'max-w-max shrink overflow-hidden');
      case 'middle':
        return revealingLong
          ? cn(PREFIX_FLOOR_AFTER_CHEVRON, 'max-w-max shrink overflow-hidden')
          : cn(PREFIX_FLOOR_AFTER_CHEVRON, 'max-w-max shrink-0 overflow-hidden');
      default:
        return 'shrink-0';
    }
  }

  function renderCrumb(
    item: BreadcrumbItem,
    originalIndex: number,
    index: number,
    slot: CrumbSlot = 'fixed',
  ) {
    return (
      <li
        key={`${item.label}-${originalIndex}`}
        className={cn('flex items-center', slotClass(slot))}
      >
        {index > 0 ? <BreadcrumbChevron /> : null}
        {crumbInner(item, originalIndex, slot)}
      </li>
    );
  }

  function renderTruncated(
    item: BreadcrumbItem,
    originalIndex: number,
    index: number,
  ) {
    const canSwap = items.length >= 4;
    return (
      <li
        key={`truncated-${originalIndex}`}
        className={cn('flex items-center', slotClass('fill'))}
      >
        {index > 0 ? <BreadcrumbChevron /> : null}
        {canSwap ? (
          <Button
            type="button"
            variant="ghost"
            size="auto"
            onClick={swapTruncated}
            aria-label={moreLabel}
            title={item.label}
            className={cn(
              'relative min-w-[4ch] w-full max-w-full justify-start overflow-hidden rounded-md px-0 py-0',
              'text-sm font-normal text-gray-500 hover:bg-transparent hover:text-primary-600',
              "before:absolute before:-inset-y-3 before:inset-x-0 before:content-['']",
            )}
          >
            <span className="block truncate">{item.label}</span>
          </Button>
        ) : (
          crumbInner(item, originalIndex, 'fill')
        )}
      </li>
    );
  }

  return (
    <nav aria-label={ariaLabel} className={cn('relative min-w-0', className)}>
      {/* Off-layout copy of the full trail — measured to know whether collapse is needed
          without first painting the overflowing path (reload flash). */}
      <ol
        ref={measureRef}
        aria-hidden
        className="pointer-events-none invisible absolute inset-x-0 top-0 flex flex-nowrap items-center overflow-hidden text-sm"
      >
        {items.map((item, originalIndex) => renderCrumb(item, originalIndex, originalIndex))}
      </ol>
      <ol
        ref={olRef}
        className="flex min-w-0 w-full flex-nowrap items-center overflow-hidden text-sm"
      >
        {entries.map((entry, index) => {
          if (entry.kind === 'truncated') {
            return renderTruncated(entry.item, entry.originalIndex, index);
          }
          const collapsing = hide !== 'none';
          const slot: CrumbSlot =
            entry.originalIndex === items.length - 1
              ? 'fixed'
              : collapsing && entry.originalIndex === 0
                ? 'catalog'
                : collapsing
                  ? 'middle'
                  : 'fixed';
          return renderCrumb(entry.item, entry.originalIndex, index, slot);
        })}
      </ol>
    </nav>
  );
}
