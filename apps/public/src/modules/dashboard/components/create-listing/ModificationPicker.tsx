'use client';

import type { VehicleModification } from '@cars/types';
import { cn } from '@/design-system';
import { CheckIcon } from '@cars/ui/icons';

interface Props {
  modifications: VehicleModification[];
  value: string;
  onChange: (modification: VehicleModification) => void;
}

function modificationSubtitle(mod: VehicleModification): string | null {
  const parts = [mod.fuelTypeName, mod.transmissionName, mod.gearName].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function ModificationPicker({ modifications, value, onChange }: Props) {
  if (modifications.length === 0) {
    return <p className="text-sm text-gray-500">—</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {modifications.map((mod) => {
        const selected = value === mod.id;
        const subtitle = modificationSubtitle(mod);
        return (
          <button
            key={mod.id}
            type="button"
            onClick={() => onChange(mod)}
            className={cn(
              'group flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-2xl border bg-white px-3 py-4 text-center transition-all duration-300 ease-out',
              selected
                ? 'border-primary-500 bg-primary-50/60 ring-2 ring-primary-200'
                : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50',
            )}
          >
            <span className="flex items-center gap-1.5">
              {selected && (
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-500 text-white">
                  <CheckIcon className="h-2.5 w-2.5" />
                </span>
              )}
              <span className={cn('text-sm font-semibold leading-tight', selected ? 'text-primary-800' : 'text-gray-900')}>
                {mod.label}
              </span>
            </span>
            {subtitle && (
              <span className={cn('text-xs leading-tight', selected ? 'text-primary-700/80' : 'text-gray-500')}>
                {subtitle}
              </span>
            )}
            {mod.optionName && mod.optionName !== mod.label && (
              <span className={cn('text-xs leading-tight', selected ? 'text-primary-700/70' : 'text-gray-400')}>
                {mod.optionName}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
