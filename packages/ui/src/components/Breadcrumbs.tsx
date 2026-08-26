import type { ElementType } from 'react';
import { cn } from '../cn';
import { ChevronRightIcon, HomeIcon } from './icons';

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
}

/**
 * Professional breadcrumb trail — semantic `<nav>` / `<ol>`, chevron separators,
 * truncated current page, keyboard-focusable links.
 */
export function Breadcrumbs({
  items,
  ariaLabel,
  className,
  linkComponent,
  showHomeIcon = true,
  lastIsCurrent = true,
}: BreadcrumbsProps) {
  if (items.length === 0) return null;

  const LinkTag = (linkComponent ?? 'a') as ElementType;

  return (
    <nav aria-label={ariaLabel} className={cn('min-w-0', className)}>
      <ol className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1 text-sm">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const isFirst = index === 0;
          const isCurrentPage = isLast && lastIsCurrent;
          const showLink = Boolean(item.href) && !isCurrentPage;

          return (
            <li key={`${item.label}-${index}`} className="flex min-w-0 max-w-full items-center gap-1">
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
