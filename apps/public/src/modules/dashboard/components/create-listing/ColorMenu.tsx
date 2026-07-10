'use client';

import { useEffect, useRef, useState } from 'react';
import type { VehicleColor } from '@cars/types';
import { cn } from '@/design-system';
import { ChevronDownIcon, CheckIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

interface Props {
  colors: VehicleColor[];
  value: string;
  onChange: (color: string) => void;
  error?: string;
  autoOpen?: boolean;
  embedded?: boolean;
}

export function ColorMenu({ colors, value, onChange, error, autoOpen = false, embedded = false }: Props) {
  const { t } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const selected = colors.find(
    (c) => c.name.toLowerCase() === value.trim().toLowerCase()
      || c.hex.toLowerCase() === value.trim().toLowerCase(),
  );
  const swatchHex = selected?.hex ?? (value.startsWith('#') ? value : '#e5e7eb');
  const displayLabel = selected?.name ?? value.trim();

  useEffect(() => {
    if (autoOpen) setOpen(true);
  }, [autoOpen]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      {!embedded && (
        <label className="text-sm font-medium text-gray-700">
          {t('car.color')} <span className="text-red-500">*</span>
        </label>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-3 rounded-xl border bg-white px-4 text-left text-sm',
          error ? 'border-red-400' : 'border-gray-200',
        )}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span
            className="h-6 w-6 shrink-0 rounded-md border border-black/10"
            style={{ backgroundColor: swatchHex }}
          />
          <span className={cn('truncate', displayLabel ? 'text-gray-900' : 'text-gray-400')}>
            {displayLabel || t('car.color.placeholder')}
          </span>
        </span>
        <ChevronDownIcon size={16} className={cn('shrink-0 text-gray-400', open && 'rotate-180')} />
      </button>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {open && (
        <div
          className={cn(
            'rounded-xl border border-gray-200 bg-white p-4 shadow-xl',
            embedded ? 'relative mt-2' : 'absolute left-0 right-0 top-full z-40 mt-2',
          )}
        >
          <div className="mb-3 flex gap-2">
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={t('car.color.placeholder')}
              className="h-10 min-w-0 flex-1 rounded-lg border border-gray-200 px-3 text-sm"
            />
            <input
              type="color"
              value={swatchHex}
              onChange={(e) => onChange(e.target.value)}
              aria-label={t('car.color')}
              className="h-10 w-10 shrink-0 cursor-pointer rounded-lg border border-gray-200 p-1"
            />
          </div>

          <div className="grid grid-cols-6 gap-2">
            {colors.map((color) => {
              const active = value === color.name;
              return (
                <button
                  key={color.id}
                  type="button"
                  title={color.name}
                  onClick={() => {
                    onChange(color.name);
                    setOpen(false);
                  }}
                  className={cn(
                    'relative flex h-9 w-9 items-center justify-center rounded-lg border-2',
                    active ? 'border-primary-600 ring-2 ring-primary-200' : 'border-gray-200',
                  )}
                  style={{ backgroundColor: color.hex }}
                >
                  {active && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/90 text-primary-700">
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
