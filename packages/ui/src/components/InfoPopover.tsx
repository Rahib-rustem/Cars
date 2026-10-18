'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../cn';
import { InfoIcon } from './icons';

export interface InfoPopoverProps {
  /** Accessible name of the trigger. */
  label: string;
  /** Panel content — may itself contain interactive elements (e.g. a nested InfoTooltip). */
  children: React.ReactNode;
  className?: string;
  panelClassName?: string;
  triggerClassName?: string;
  icon?: React.ReactNode;
}

const MARGIN = 8;
const GAP = 6;
/** Grace period to move the pointer from the trigger into the panel without it closing. */
const CLOSE_DELAY_MS = 150;

/**
 * An "i" trigger that opens an interactive panel: on hover (desktop) or tap (touch). Unlike
 * InfoTooltip the panel takes pointer events and stays open while the pointer is over it, so it
 * can hold a second-level hover (e.g. "how is this calculated? ⓘ"). Rendered in document.body
 * with fixed positioning — an overflow-hidden ancestor can't clip it. Escape / outside tap close.
 */
export function InfoPopover({ label, children, className, panelClassName, triggerClassName, icon }: InfoPopoverProps) {
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const closeTimer = React.useRef<number | null>(null);
  const [mounted, setMounted] = React.useState(false);
  const [hovering, setHovering] = React.useState(false);
  const [pinned, setPinned] = React.useState(false);
  const [pos, setPos] = React.useState<{ top: number; left: number } | null>(null);
  const panelId = React.useId();
  const open = hovering || pinned;

  React.useEffect(() => setMounted(true), []);

  const cancelClose = () => {
    if (closeTimer.current != null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  const enter = () => {
    cancelClose();
    setHovering(true);
  };
  const leave = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setHovering(false), CLOSE_DELAY_MS);
  };
  React.useEffect(() => cancelClose, []);

  const place = React.useCallback(() => {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) return;
    const t = trigger.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const below = vh - t.bottom - GAP - MARGIN >= p.height || t.top - GAP - MARGIN < p.height;
    const top = below ? t.bottom + GAP : t.top - GAP - p.height;
    const left = Math.min(Math.max(t.left, MARGIN), Math.max(MARGIN, vw - p.width - MARGIN));
    setPos({ top: Math.max(MARGIN, top), left });
  }, []);

  React.useLayoutEffect(() => {
    if (!open) return;
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open, place]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinned(false);
        setHovering(false);
        triggerRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      // A nested tooltip's bubble lives elsewhere in <body>; treat any tooltip as "inside".
      if ((target as Element).closest?.('[role="tooltip"]')) return;
      setPinned(false);
      setHovering(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  return (
    <span className={cn('relative inline-flex align-middle', className)} onMouseEnter={enter} onMouseLeave={leave}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setPinned((v) => !v)}
        className={cn(
          'inline-flex h-6 w-6 items-center justify-center rounded-full text-gray-400 transition-colors hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600/40',
          open && 'text-gray-700',
          triggerClassName,
        )}
      >
        {icon ?? <InfoIcon size={17} />}
      </button>
      {mounted && open
        ? createPortal(
            <div
              ref={panelRef}
              id={panelId}
              role="dialog"
              aria-label={label}
              onMouseEnter={enter}
              onMouseLeave={leave}
              style={{ position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
              className={cn(
                'z-[1000] w-80 max-w-[calc(100vw-1rem)] rounded-xl border border-gray-200 bg-white p-3.5',
                'text-sm text-gray-700 shadow-xl',
                pos ? 'opacity-100' : 'opacity-0',
                panelClassName,
              )}
            >
              {children}
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}
