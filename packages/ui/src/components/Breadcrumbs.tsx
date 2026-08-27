'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ElementType } from 'react';
import { cn } from '../cn';
import { ChevronRightIcon, HomeIcon, MoreHorizontalIcon } from './icons';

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
  /** Accessible label for the "show hidden crumbs" (…) button, shown only when collapsed. */
  moreLabel?: string;
}

// Tailwind's `sm` breakpoint — collapsing is a mobile-only affordance; laptop/desktop
// never engages it, even if a trail were ever measured as overflowing there.
const MOBILE_QUERY = '(max-width: 639px)';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type VisibleEntry =
  | { kind: 'item'; item: BreadcrumbItem; originalIndex: number }
  | { kind: 'ellipsis' };

/**
 * Professional breadcrumb trail — semantic `<nav>` / `<ol>`, chevron separators,
 * truncated current page, keyboard-focusable links.
 *
 * On mobile widths, a trail that doesn't fit on one line collapses to
 * first-crumb … last-two-crumbs behind a "…" button (tap to reveal the rest)
 * instead of wrapping to a second line or scrolling — both read as broken next
 * to a sibling on the same row (e.g. the listing ID chip). A trail that already
 * fits, and the whole trail at `sm:` and up, renders exactly as before.
 */
export function Breadcrumbs({
  items,
  ariaLabel,
  className,
  linkComponent,
  showHomeIcon = true,
  lastIsCurrent = true,
  moreLabel = 'Show full path',
}: BreadcrumbsProps) {
  const olRef = useRef<HTMLOListElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useIsomorphicLayoutEffect(() => {
    const el = olRef.current;
    if (!el) return;

    const check = () => {
      const isMobile =
        typeof window.matchMedia === 'function' && window.matchMedia(MOBILE_QUERY).matches;
      setOverflowing(isMobile && el.scrollWidth > el.clientWidth + 1);
    };
    check();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  const LinkTag = (linkComponent ?? 'a') as ElementType;
  const collapsed = overflowing && !expanded && items.length > 2;

  const visibleEntries: VisibleEntry[] = collapsed
    ? [
        { kind: 'item', item: items[0]!, originalIndex: 0 },
        { kind: 'ellipsis' },
        ...items
          .slice(-2)
          .map((item, i) => ({ kind: 'item' as const, item, originalIndex: items.length - 2 + i })),
      ]
    : items.map((item, originalIndex) => ({ kind: 'item' as const, item, originalIndex }));

  return (
    <nav aria-label={ariaLabel} className={cn('min-w-0', className)}>
      <ol
        ref={olRef}
        className="flex min-w-0 flex-nowrap items-center gap-x-1 overflow-hidden text-sm"
      >
        {visibleEntries.map((entry, index) => {
          if (entry.kind === 'ellipsis') {
            return (
              <li key="ellipsis" className="flex shrink-0 items-center gap-1">
                <ChevronRightIcon size={14} className="mx-0.5 shrink-0 text-gray-300" aria-hidden />
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  aria-label={moreLabel}
                  className={cn(
                    'relative inline-flex shrink-0 items-center rounded-md p-1 text-gray-400',
                    'transition-colors hover:text-primary-600',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-1',
                    "before:absolute before:-inset-2 before:content-['']",
                  )}
                >
                  <MoreHorizontalIcon size={16} />
                </button>
              </li>
            );
          }

          const { item, originalIndex } = entry;
          const isLast = originalIndex === items.length - 1;
          const isFirst = originalIndex === 0;
          const isCurrentPage = isLast && lastIsCurrent;
          const showLink = Boolean(item.href) && !isCurrentPage;

          return (
            <li key={`${item.label}-${originalIndex}`} className="flex min-w-0 shrink-0 items-center gap-1">
              {index > 0 ? (
                <ChevronRightIcon
                  size={14}
                  className="mx-0.5 shrink-0 text-gray-300"
                  aria-hidden
                />
              ) : null}

              {showLink ? (
                <LinkTag
                  href={item.href!}
                  className={cn(
                    'relative inline-flex min-w-0 max-w-[12rem] items-center gap-1 truncate rounded-md',
                    'text-gray-500 transition-colors hover:text-primary-600',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-1',
                    'sm:max-w-[16rem]',
                    // Visual size stays a plain text link (no box/padding), but the tappable
                    // area is expanded to Google/Lighthouse's ~44px minimum via an invisible
                    // pseudo-element — see docs/SEO_TODO.md's mobile tap-target audit.
                    "before:absolute before:-inset-y-3 before:inset-x-0 before:content-['']",
                  )}
                >
                  {isFirst && showHomeIcon ? (
                    <HomeIcon size={14} className="shrink-0 text-gray-400" aria-hidden />
                  ) : null}
                  <span className="truncate">{item.label}</span>
                </LinkTag>
              ) : (
                <span
                  className="inline-flex min-w-0 max-w-[14rem] items-center gap-1 truncate font-medium text-gray-900 sm:max-w-md"
                  aria-current={isCurrentPage ? 'page' : undefined}
                  title={item.label}
                >
                  {isFirst && showHomeIcon && !item.href ? (
                    <HomeIcon size={14} className="shrink-0 text-gray-400" aria-hidden />
                  ) : null}
                  <span className="truncate">{item.label}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
