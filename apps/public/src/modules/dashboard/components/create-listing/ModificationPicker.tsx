'use client';

import { useEffect, useRef, useState } from 'react';
import type { VehicleModification } from '@cars/types';
import { cn } from '@/design-system';
import { ChevronDownIcon } from '@cars/ui/icons';

interface Props {
  modifications: VehicleModification[];
  value: string;
  onChange: (modification: VehicleModification) => void;
}

export function ModificationPicker({ modifications, value, onChange }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  if (modifications.length === 0) {
    return <p className="text-sm text-gray-500">—</p>;
  }

  const selected = modifications.find((m) => m.id === value);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex h-11 w-full items-center justify-between rounded-xl border bg-white px-4 text-left text-sm',
          'border-gray-200',
        )}
      >
        <span className={cn('truncate', selected ? 'text-gray-900' : 'text-gray-400')}>
          {selected?.label || '—'}
        </span>
        <ChevronDownIcon className="h-4 w-4 shrink-0 text-gray-400" />
      </button>

      {open && (
        <div className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
          {modifications.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => {
                onChange(mod);
                setOpen(false);
              }}
              className={cn(
                'block w-full px-4 py-2.5 text-left text-sm hover:bg-gray-50',
                value === mod.id && 'bg-primary-50 text-primary-700',
              )}
            >
              {mod.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
