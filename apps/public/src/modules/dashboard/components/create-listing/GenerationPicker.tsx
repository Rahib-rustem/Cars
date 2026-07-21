'use client';

import type { VehicleGeneration } from '@cars/types';
import { cn } from '@/design-system';
import { CheckIcon } from '@cars/ui/icons';

interface Props {
  generations: VehicleGeneration[];
  value: string;
  onChange: (generation: VehicleGeneration) => void;
}

export function GenerationPicker({ generations, value, onChange }: Props) {
  if (generations.length === 0) {
    return <p className="text-sm text-gray-500">—</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {generations.map((gen) => {
        const selected = value === gen.id;
        const image = gen.thumbnailUrl || gen.photoUrl;
        const label = [gen.yearsLabel, gen.name].filter(Boolean).join(', ');
        return (
          <button
            key={`${gen.id}-${gen.yearsLabel}`}
            type="button"
            onClick={() => onChange(gen)}
            className={cn(
              'group relative overflow-hidden rounded-xl border text-left transition-all',
              selected
                ? 'border-primary-500 ring-2 ring-primary-200'
                : 'border-gray-200 hover:border-primary-300',
            )}
          >
            <div className="aspect-[16/10] w-full bg-gray-100">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt={label} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">—</div>
              )}
            </div>
            <div className="flex items-center gap-1.5 px-2 py-2">
              <span
                className={cn(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                  selected ? 'border-primary-500 bg-primary-500 text-white' : 'border-gray-300 bg-white',
                )}
              >
                {selected && <CheckIcon className="h-2.5 w-2.5" />}
              </span>
              <span className="truncate text-xs font-medium text-gray-900">{label}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
