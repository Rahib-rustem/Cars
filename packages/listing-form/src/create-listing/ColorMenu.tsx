'use client';

import { useRef, useState } from 'react';
import type { VehicleColor } from '@cars/types';
import { Button, cn } from '@cars/ui';
import { ChevronDownIcon, CheckIcon } from '@cars/ui/icons';
import { useDismissOnOutside } from '@cars/ui/hooks/useDismissOnOutside';
import { useListingFormI18n } from '../env/ListingFormEnv';

interface Props {
  colors: VehicleColor[];
  value: string;
  onChange: (color: string) => void;
  error?: string;
  /** @deprecated Inline grid is always shown when embedded. */
  autoOpen?: boolean;
  embedded?: boolean;
}

/** Perceived brightness (YIQ) — decides check-mark contrast on light swatches. */
function isLightColor(hex: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 168;
}

function ColorGrid({
  colors,
  value,
  onChange,
}: {
  colors: VehicleColor[];
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-7">
      {colors.map((color) => {
        const active = value === color.name;
        const light = isLightColor(color.hex);
        return (
          <Button
            key={color.id}
            type="button"
            variant="ghost"
            title={color.name}
            aria-pressed={active}
            onClick={() => onChange(color.name)}
            className={cn(
              // No outer card-chip border here (unlike other create-listing chips) — the
              // swatch itself is the recognizable shape; a rectangular border around it just
              // adds visual noise. Active/hover still read via background tint alone.
              'group h-auto flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 font-normal shadow-none',
              active ? 'bg-primary-50 hover:bg-primary-50' : 'hover:bg-primary-50/40',
            )}
          >
            <span
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-sm transition-all duration-150',
                // Kept even though other chips dropped theirs: a white/near-white swatch is
                // otherwise invisible against this card's white background.
                light ? 'border-gray-300' : 'border-black/10',
                active
                  ? 'ring-2 ring-primary-600 ring-offset-2'
                  : 'group-hover:scale-110 group-hover:shadow',
              )}
              style={{ backgroundColor: color.hex }}
            >
              {active && (
                <CheckIcon size={16} className={light ? 'text-gray-900' : 'text-white'} />
              )}
            </span>
            <span
              className={cn(
                'line-clamp-2 max-w-full text-center text-[11px] leading-tight break-words',
                active ? 'font-semibold text-primary-700' : 'text-gray-600',
              )}
            >
              {color.name}
            </span>
          </Button>
        );
      })}
    </div>
  );
}

export function ColorMenu({ colors, value, onChange, error, embedded = false }: Props) {
  const { t } = useListingFormI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useDismissOnOutside(open, rootRef, () => setOpen(false));

  const selected = colors.find(
    (c) => c.name.toLowerCase() === value.trim().toLowerCase()
      || c.hex.toLowerCase() === value.trim().toLowerCase(),
  );
  const swatchHex = selected?.hex ?? (value.startsWith('#') ? value : '#e5e7eb');
  const displayLabel = selected?.name ?? value.trim();

  if (embedded) {
    return (
      <div className="flex flex-col gap-2">
        <ColorGrid colors={colors} value={value} onChange={onChange} />
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      <label className="text-sm font-medium text-gray-700">
        {t('car.color')} <span className="text-red-500">*</span>
      </label>

      <Button
        type="button"
        variant="ghost"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-3 rounded-xl border bg-white px-4 text-left text-sm font-normal shadow-none hover:border-gray-300',
          'border-gray-200',
        )}
      >
        <span className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              'h-6 w-6 shrink-0 rounded-full border shadow-sm',
              isLightColor(swatchHex) ? 'border-gray-300' : 'border-black/10',
            )}
            style={{ backgroundColor: swatchHex }}
          />
          <span className={cn('truncate', displayLabel ? 'text-gray-900' : 'text-gray-400')}>
            {displayLabel || t('car.color.placeholder')}
          </span>
        </span>
        <ChevronDownIcon size={16} className={cn('shrink-0 text-gray-400', open && 'rotate-180')} />
      </Button>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 min-w-[320px] rounded-xl border border-gray-200 bg-white p-3 shadow-xl">
          <ColorGrid
            colors={colors}
            value={value}
            onChange={(color) => {
              onChange(color);
              setOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}
