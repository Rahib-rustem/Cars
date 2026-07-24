'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../cn';
import { ChevronDownIcon } from '../icons';

export interface DropdownMenuItem {
  key: string;
  label: string;
  onClick: () => void;
  icon?: ReactNode;
  variant?: 'default' | 'danger';
  disabled?: boolean;
}

export interface DropdownMenuProps {
  trigger: ReactNode;
  items: DropdownMenuItem[];
  align?: 'left' | 'right';
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  /** Show chevron next to trigger (default true) */
  showChevron?: boolean;
  /** Accessible name for the menu button */
  ariaLabel?: string;
  /** Optional non-interactive header (e.g. phone / email) */
  header?: ReactNode;
}

interface MenuCoords {
  top: number;
  left: number;
  minWidth: number;
}

export function DropdownMenu({
  trigger,
  items,
  align = 'right',
  className,
  triggerClassName,
  menuClassName,
  showChevron = true,
  ariaLabel,
  header,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setCoords(null);
      return;
    }

    function place() {
      const triggerEl = triggerRef.current;
      if (!triggerEl) return;

      const rect = triggerEl.getBoundingClientRect();
      const menuEl = menuRef.current;
      const menuWidth = menuEl?.offsetWidth ?? Math.max(rect.width, 208);
      const menuHeight = menuEl?.offsetHeight ?? 0;
      const gap = 8;
      const pad = 8;

      const estimatedHeight = menuHeight || 44 * items.length + (header ? 48 : 0) + 12;
      const spaceBelow = window.innerHeight - rect.bottom - pad;
      const openUp = spaceBelow < estimatedHeight && rect.top > spaceBelow;
      const top = openUp
        ? Math.max(pad, rect.top - estimatedHeight - gap)
        : rect.bottom + gap;

      let left = align === 'right' ? rect.right - menuWidth : rect.left;
      left = Math.min(Math.max(pad, left), window.innerWidth - menuWidth - pad);

      setCoords({ top, left, minWidth: Math.max(rect.width, 208) });
    }

    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, align, items.length, header]);

  useEffect(() => {
    if (!open) return;

    function onDocClick(e: MouseEvent) {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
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
  }, [open]);

  const menu =
    open &&
    typeof document !== 'undefined' &&
    createPortal(
      <div
        ref={menuRef}
        role="menu"
        style={{
          position: 'fixed',
          top: coords?.top ?? 0,
          left: coords?.left ?? 0,
          minWidth: coords?.minWidth ?? 208,
          visibility: coords ? 'visible' : 'hidden',
        }}
        className={cn(
          'z-[80] overflow-hidden rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl shadow-gray-900/10',
          menuClassName,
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
              'flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-medium transition-colors disabled:opacity-50',
              item.variant === 'danger'
                ? 'text-red-600 hover:bg-red-50'
                : 'text-gray-700 hover:bg-gray-50',
            )}
            onClick={() => {
              setOpen(false);
              item.onClick();
            }}
          >
            {item.icon ? <span className="shrink-0">{item.icon}</span> : null}
            <span>{item.label}</span>
          </button>
        ))}
      </div>,
      document.body,
    );

  return (
    <div ref={triggerRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        className={cn(
          'inline-flex items-center gap-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600',
          triggerClassName,
        )}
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
      {menu}
    </div>
  );
}
