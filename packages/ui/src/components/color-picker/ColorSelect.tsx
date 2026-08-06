'use client';

import * as React from 'react';
import { cn } from '../../cn';
import { CheckIcon, ChevronDownIcon } from '../icons';
import { floatingLabelTextClassName } from '../floatingLabel';
import type { ColorPickerOption } from './ColorPicker';

export interface ColorSelectProps {
  /** Selected color label ('' = none) */
  value: string;
  options: ColorPickerOption[];
  /** Called with the color label, or '' when cleared */
  onChange: (label: string) => void;
  placeholder?: string;
  clearLabel?: string;
  className?: string;
  'aria-label'?: string;
  /** Outline floating label (same motion as filter selects). */
  floatingLabel?: boolean;
}

/** Compact select-style color picker: swatch + name trigger, swatch grid dropdown. */
export function ColorSelect({
  value,
  options,
  onChange,
  placeholder = '—',
  clearLabel,
  className,
  'aria-label': ariaLabel,
  floatingLabel = false,
}: ColorSelectProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);

  const selected = options.find(
    (o) => o.label.toLowerCase() === value.trim().toLowerCase(),
  );
  const floated = floatingLabel && (open || !!selected);

  React.useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-label={ariaLabel ?? placeholder}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex h-10 w-full items-center gap-2 rounded-lg border bg-white px-3 text-sm transition-colors',
          'focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600/40',
          floatingLabel && floated ? 'pb-1.5 pt-3' : '',
          open ? 'border-primary-600' : 'border-gray-200 hover:border-gray-300',
          selected ? 'text-gray-900' : floatingLabel ? 'text-transparent' : 'text-gray-500',
        )}
      >
        {selected && (
          <span
            className="h-4 w-4 shrink-0 rounded-full border border-black/10 shadow-inner"
            style={{ backgroundColor: selected.hex }}
          />
        )}
        <span className={cn('min-w-0 flex-1 truncate text-left', floatingLabel && !selected && 'invisible')}>
          {selected ? selected.label : floatingLabel ? '-' : placeholder}
        </span>
        <ChevronDownIcon
          size={14}
          className={cn('shrink-0 text-gray-400 transition-transform', open && 'rotate-180')}
        />
      </button>
      {floatingLabel ? (
        <span className={floatingLabelTextClassName(floated, { accent: open })} aria-hidden>
          {placeholder}
        </span>
      ) : null}

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-max min-w-full rounded-xl border border-gray-200 bg-white p-3 shadow-lg">
          {clearLabel && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className={cn(
                'mb-2 w-full rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors',
                selected
                  ? 'border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                  : 'border-primary-600 bg-primary-50 text-primary-700',
              )}
            >
              {clearLabel}
            </button>
          )}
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
                    active
                      ? 'border-primary-600 ring-2 ring-primary-200'
                      : 'border-gray-200 hover:border-gray-400',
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
    </div>
  );
}
