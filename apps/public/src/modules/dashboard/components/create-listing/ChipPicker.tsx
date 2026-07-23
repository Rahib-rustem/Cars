'use client';

import type { VehicleOption } from '@cars/types';
import { Button, cn } from '@/design-system';

interface Props {
  options: VehicleOption[];
  value: string;
  onChange: (option: VehicleOption) => void;
}

/** Soft tiles matching MakePicker — same family as other cascade pickers. */
export function ChipPicker({ options, value, onChange }: Props) {
  if (options.length === 0) {
    return <p className="text-sm text-gray-500">—</p>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = value === option.id;
        return (
          <Button
            key={option.id}
            type="button"
            variant="ghost"
            onClick={() => onChange(option)}
            className={cn(
              'h-auto rounded-xl border-2 px-4 py-2.5 text-sm font-medium shadow-none',
              selected
                ? 'border-primary-500 bg-primary-50 text-primary-800 hover:bg-primary-50'
                : 'border-gray-100 bg-white text-gray-800 hover:border-primary-200 hover:bg-primary-50/40',
            )}
          >
            {option.name}
          </Button>
        );
      })}
    </div>
  );
}
