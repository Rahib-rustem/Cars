'use client';

import type { VehicleOption } from '@cars/types';
import { Button, cn } from '@/design-system';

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
          <Button
            key={option.id}
            type="button"
            variant="ghost"
            aria-pressed={selected}
            onClick={() => toggle(option.id)}
            className={cn(
              'h-auto rounded-full border px-4 py-2.5 text-sm font-medium shadow-none',
              selected
                ? 'border-primary-500 bg-primary-50 text-primary-700 hover:bg-primary-50'
                : 'border-gray-200 bg-white text-gray-800 hover:border-primary-300',
            )}
          >
            {option.name}
          </Button>
        );
      })}
    </div>
  );
}
