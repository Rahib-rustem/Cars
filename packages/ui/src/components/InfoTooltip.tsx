'use client';

import * as React from 'react';
import { cn } from '../cn';
import { InfoIcon } from './icons';

export interface InfoTooltipProps {
  /** The explanatory text shown on hover / focus / tap. */
  text: string;
  /** Accessible name for the trigger button (defaults to the text). */
  label?: string;
  className?: string;
  /** Which side the bubble grows toward. `right` (default) is safest inside cards. */
  align?: 'right' | 'left';
}

/**
 * A small "i" trigger that reveals a short hint on hover, keyboard focus, or tap —
 * so a field's guidance doesn't take a permanent line of vertical space under it.
 * CSS-only visibility (group-hover / group-focus-within) plus a click toggle for touch.
 */
export function InfoTooltip({ text, label, className, align = 'right' }: InfoTooltipProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <span className={cn('group relative inline-flex align-middle', className)}>
      <button
        type="button"
        aria-label={label ?? text}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setOpen(false)}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-gray-400 transition-colors hover:text-gray-600 focus:outline-none focus-visible:ring-1 focus-visible:ring-primary-600/40"
      >
        <InfoIcon size={15} />
      </button>
      <span
        role="tooltip"
        className={cn(
          'pointer-events-none absolute top-6 z-30 w-56 rounded-lg bg-slate-900 px-3 py-2',
          'text-xs font-normal leading-relaxed text-white shadow-lg',
          'opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100',
          open && 'opacity-100',
          align === 'right' ? 'left-0' : 'right-0',
        )}
      >
        {text}
      </span>
    </span>
  );
}
