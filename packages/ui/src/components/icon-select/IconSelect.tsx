'use client';

import * as React from 'react';
import { cn } from '../../cn';
import { CheckIcon, ChevronDownIcon } from '../icons';

export interface IconSelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  description?: string;
}

export interface IconSelectProps {
  label?: string;
  value: string;
  options: IconSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
}

export function IconSelect({
  label,
  value,
  options,
  onChange,
  placeholder = '—',
  error,
  disabled,
  className,
}: IconSelectProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);

  const selected = options.find((o) => o.value === value);

  React.useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative flex flex-col gap-1.5', className)}>
      {label && <label className="text-sm font-medium text-gray-700">{label}</label>}

      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-left text-sm',
          'transition-colors focus:outline-none focus:ring-1 focus:ring-primary-600/40 focus:border-primary-600',
          error ? 'border-red-400' : 'border-gray-200',
          disabled && 'cursor-not-allowed bg-gray-50 opacity-60',
        )}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {selected?.icon && <span className="shrink-0 text-gray-500">{selected.icon}</span>}
          <span className={cn('truncate', selected ? 'text-gray-900' : 'text-gray-400')}>
            {selected?.label ?? placeholder}
          </span>
        </span>
        <ChevronDownIcon size={16} className={cn('shrink-0 text-gray-400 transition-transform', open && 'rotate-180')} />
      </button>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
        >
          {options.map((option) => {
            const active = option.value === value;
            return (
              <li key={option.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-primary-50',
                    active && 'bg-primary-50/70',
                  )}
                >
                  {option.icon && (
                    <span className={cn('shrink-0', active ? 'text-primary-600' : 'text-gray-400')}>
                      {option.icon}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className={cn('block font-medium', active ? 'text-gray-900' : 'text-gray-800')}>
                      {option.label}
                    </span>
                    {option.description && (
                      <span className="block text-xs text-gray-500">{option.description}</span>
                    )}
                  </span>
                  {active && <CheckIcon size={14} className="shrink-0 text-primary-600" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
