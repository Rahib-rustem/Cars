'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../cn';
import { InfoIcon } from './icons';

interface InfoTooltipBaseProps {
  className?: string;
  /** Which side the bubble grows toward. `right` (default) is safest inside cards. */
  align?: 'right' | 'left';
  /** Extra classes for the bubble, e.g. a wider width for structured content. */
  bubbleClassName?: string;
  /** Which way the bubble opens; `top` for triggers near a clipped (overflow-hidden) bottom edge. */
  side?: 'bottom' | 'top';
  /** Replaces the default "i" glyph, e.g. a feature icon whose meaning the bubble explains. */
  icon?: React.ReactNode;
  /** Extra classes for the trigger button (colour/size of a custom icon). */
  triggerClassName?: string;
  /**
   * Render the bubble in document.body with fixed positioning, so an `overflow-hidden`
   * ancestor (animated form groups, cards) can't clip it. Flips above / clamps to the
   * viewport edges when there's no room.
   */
  portal?: boolean;
}

export type InfoTooltipProps = InfoTooltipBaseProps &
  (
    | {
        /** The explanatory text shown on hover / focus / tap. */
        text: string;
        /** Accessible name for the trigger button (defaults to the text). */
        label?: string;
      }
    | {
        /** Structured content (e.g. a breakdown list) shown on hover / focus / tap. */
        text: React.ReactNode;
        /** Required: non-text content can't double as the trigger's accessible name. */
        label: string;
      }
  );

/**
 * A small "i" trigger that reveals a short hint on hover, keyboard focus, or tap —
 * so a field's guidance doesn't take a permanent line of vertical space under it.
 * CSS-only visibility (group-hover / group-focus-within) plus a click toggle for touch.
 */
export function InfoTooltip({
  text,
  label,
  className,
  align = 'right',
  bubbleClassName,
  side = 'bottom',
  icon,
  triggerClassName,
  portal = false,
}: InfoTooltipProps) {
  const [open, setOpen] = React.useState(false);
  const accessibleName = label ?? (typeof text === 'string' ? text : undefined);

  if (portal) {
    return (
      <PortalTooltip
        text={text}
        accessibleName={accessibleName}
        className={className}
        bubbleClassName={bubbleClassName}
        side={side}
        icon={icon}
        triggerClassName={triggerClassName}
      />
    );
  }

  return (
    <span className={cn('group relative inline-flex align-middle', className)}>
      <button
        type="button"
        aria-label={accessibleName}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setOpen(false)}
        className={cn(
          'inline-flex h-5 w-5 items-center justify-center rounded-full text-gray-400 transition-colors hover:text-gray-600 focus:outline-none focus-visible:ring-1 focus-visible:ring-primary-600/40',
          triggerClassName,
        )}
      >
        {icon ?? <InfoIcon size={15} />}
      </button>
      <span
        role="tooltip"
        className={cn(
          'pointer-events-none absolute z-30 w-56 rounded-lg bg-slate-900 px-3 py-2',
          side === 'top' ? 'bottom-6' : 'top-6',
          'text-xs font-normal leading-relaxed text-white shadow-lg',
          'opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100',
          open && 'opacity-100',
          align === 'right' ? 'left-0' : 'right-0',
          bubbleClassName,
        )}
      >
        {text}
      </span>
    </span>
  );
}

const VIEWPORT_MARGIN = 8;
const GAP = 6;

/** Fixed-position variant: hover/focus/tap driven by state, since CSS group-hover can't reach a portal. */
function PortalTooltip({
  text,
  accessibleName,
  className,
  bubbleClassName,
  side,
  icon,
  triggerClassName,
}: {
  text: React.ReactNode;
  accessibleName?: string;
  className?: string;
  bubbleClassName?: string;
  side: 'bottom' | 'top';
  icon?: React.ReactNode;
  triggerClassName?: string;
}) {
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const bubbleRef = React.useRef<HTMLSpanElement>(null);
  const [mounted, setMounted] = React.useState(false);
  const [hover, setHover] = React.useState(false);
  const [focus, setFocus] = React.useState(false);
  const [pinned, setPinned] = React.useState(false);
  const [pos, setPos] = React.useState<{ top: number; left: number } | null>(null);
  const tooltipId = React.useId();
  const visible = hover || focus || pinned;

  React.useEffect(() => setMounted(true), []);

  const place = React.useCallback(() => {
    const trigger = triggerRef.current;
    const bubble = bubbleRef.current;
    if (!trigger || !bubble) return;
    const t = trigger.getBoundingClientRect();
    const b = bubble.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const roomBelow = vh - t.bottom - GAP - VIEWPORT_MARGIN;
    const roomAbove = t.top - GAP - VIEWPORT_MARGIN;
    const above = side === 'top' ? roomAbove >= b.height || roomAbove > roomBelow : roomBelow < b.height && roomAbove > roomBelow;
    const top = above ? t.top - GAP - b.height : t.bottom + GAP;
    const left = Math.min(Math.max(t.left, VIEWPORT_MARGIN), Math.max(VIEWPORT_MARGIN, vw - b.width - VIEWPORT_MARGIN));
    setPos({ top: Math.max(VIEWPORT_MARGIN, top), left });
  }, [side]);

  React.useLayoutEffect(() => {
    if (!visible) return;
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [visible, place]);

  return (
    <span
      className={cn('relative inline-flex align-middle', className)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={accessibleName}
        aria-expanded={visible}
        aria-describedby={tooltipId}
        onClick={() => setPinned((v) => !v)}
        onFocus={() => setFocus(true)}
        onBlur={() => {
          setFocus(false);
          setPinned(false);
        }}
        className={cn(
          'inline-flex h-5 w-5 items-center justify-center rounded-full text-gray-400 transition-colors hover:text-gray-600 focus:outline-none focus-visible:ring-1 focus-visible:ring-primary-600/40',
          triggerClassName,
        )}
      >
        {icon ?? <InfoIcon size={15} />}
      </button>
      {mounted
        ? createPortal(
            <span
              ref={bubbleRef}
              id={tooltipId}
              role="tooltip"
              data-visible={visible}
              style={{ position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
              className={cn(
                'pointer-events-none z-[1000] w-56 max-w-[calc(100vw-1rem)] rounded-lg bg-slate-900 px-3 py-2',
                'text-xs font-normal leading-relaxed text-white shadow-lg transition-opacity duration-150',
                visible && pos ? 'opacity-100' : 'opacity-0',
                bubbleClassName,
              )}
            >
              {text}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}
