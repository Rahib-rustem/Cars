'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '../../cn';
import { ChevronDownIcon } from '../icons';

export interface DropdownMenuItem {
  key: string;
  label: string;
  onClick: () => void;
  variant?: 'default' | 'danger';
  disabled?: boolean;
}

export interface DropdownMenuProps {
  trigger: ReactNode;
  items: DropdownMenuItem[];
  align?: 'left' | 'right';
  className?: string;
  /** Show chevron next to trigger (default true) */
  showChevron?: boolean;
  /** Accessible name for the menu button */
  ariaLabel?: string;
  /** Optional non-interactive header (e.g. phone / email) */
  header?: ReactNode;
}

export function DropdownMenu({
  trigger,
  items,
  align = 'right',
  className,
  showChevron = true,
  ariaLabel,
  header,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div ref={ref} className={cn('relative inline-block', className)}>
      <button
        type="button"
        className="inline-flex items-center gap-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={ariaLabel}
      >
        {trigger}
        {showChevron && (
          <ChevronDownIcon
            size={14}
            className={cn('text-gray-400 transition-transform', open && 'rotate-180')}
          />
        )}
      </button>
      {open && (
        <div
          role="menu"
          className={cn(
            'absolute z-[60] mt-2 min-w-[13rem] rounded-xl border border-gray-200 bg-white py-1.5 shadow-lg',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {header && <div className="border-b border-gray-100 px-3.5 py-2.5">{header}</div>}
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className={cn(
                'block w-full px-3.5 py-2.5 text-left text-sm font-medium transition-colors disabled:opacity-50',
                item.variant === 'danger'
                  ? 'text-red-600 hover:bg-red-50'
                  : 'text-gray-700 hover:bg-gray-50',
              )}
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
