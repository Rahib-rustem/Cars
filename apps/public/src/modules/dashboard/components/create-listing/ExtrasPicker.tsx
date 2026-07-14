'use client';

import type { VehicleOption } from '@cars/types';
import { cn } from '@/design-system';

interface Props {
  options: VehicleOption[];
  value: string[];
  onChange: (extras: string[]) => void;
}

export function ExtrasPicker({ options, value, onChange }: Props) {
  if (options.length === 0) {
    return <p className="text-sm text-gray-500">—</p>;
  }

  function toggle(id: string) {
    if (value.includes(id)) {
      onChange(value.filter((v) => v !== id));
    } else {
      onChange([...value, id]);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = value.includes(option.id);
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => toggle(option.id)}
            className={cn(
              'rounded-full border px-4 py-2.5 text-sm font-medium transition-colors',
              selected
                ? 'border-primary-500 bg-primary-500 text-white shadow-sm'
                : 'border-gray-200 bg-white text-gray-800 hover:border-primary-300',
            )}
          >
            {option.name}
          </button>
        );
      })}
    </div>
  );
}
