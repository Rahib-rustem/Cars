'use client';

import * as React from 'react';
import { cn } from '../../cn';
import { CheckIcon, ChevronDownIcon } from '../icons';

export interface ColorPickerOption {
  id: string;
  hex: string;
  label: string;
}

export interface ColorPickerProps {
  label?: string;
  value: string;
  options: ColorPickerOption[];
  onChange: (label: string) => void;
  placeholder?: string;
  error?: string;
  className?: string;
}

export function ColorPicker({
  label,
  value,
  options,
  onChange,
  placeholder = '—',
  error,
  className,
}: ColorPickerProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);

  const selected = options.find(
    (o) => o.label.toLowerCase() === value.trim().toLowerCase() || o.id === value.trim().toLowerCase(),
  );
  const swatchHex = selected?.hex ?? '#e5e7eb';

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

      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            // text-base on mobile: iOS Safari auto-zooms on focus into any input under 16px.
            'h-10 min-w-0 flex-1 rounded-lg border bg-white px-3 text-base text-gray-900 placeholder:text-gray-400 sm:text-sm',
            'transition-colors focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600/40',
            error ? 'border-red-400' : 'border-gray-200',
          )}
        />

        <button
          type="button"
          aria-label={label}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 transition-colors',
            open ? 'border-primary-600 ring-2 ring-primary-200' : 'border-gray-200 hover:border-gray-300',
          )}
        >
          <span
            className="h-6 w-6 rounded-md border border-black/10 shadow-inner"
            style={{ backgroundColor: swatchHex }}
          />
          <ChevronDownIcon
            size={12}
            className={cn('absolute -bottom-0.5 -right-0.5 text-gray-400 transition-transform', open && 'rotate-180')}
          />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-xl border border-gray-200 bg-white p-3 shadow-lg">
          <div className="grid grid-cols-6 gap-1.5">
            {options.map((option) => {
              const active = selected?.id === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  title={option.label}
                  aria-label={option.label}
                  aria-pressed={active}
                  onClick={() => {
                    onChange(option.label);
                    setOpen(false);
                  }}
                  className={cn(
                    'relative flex h-8 w-8 items-center justify-center rounded-lg border transition-all',
                    active ? 'border-primary-600 ring-2 ring-primary-200' : 'border-gray-200 hover:border-gray-300',
                  )}
                  style={{ backgroundColor: option.hex }}
                >
                  {active && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/90 text-primary-700 shadow-sm">
                      <CheckIcon size={10} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
