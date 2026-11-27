'use client';

import type { VehicleGeneration } from '@cars/types';
import { Button, cn } from '@/design-system';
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
          <Button
            key={`${gen.id}-${gen.yearsLabel}`}
            type="button"
            variant="ghost"
            size="auto"
            aria-pressed={selected}
            onClick={() => onChange(gen)}
            className={cn(
              'group relative min-h-0 w-full flex-col items-stretch justify-start gap-0',
              'overflow-hidden rounded-xl border-2 p-0 text-left font-normal shadow-none',
              selected
                ? 'border-primary-500 bg-primary-50 ring-2 ring-primary-200 hover:bg-primary-50'
                : 'border-gray-100 hover:border-primary-200 hover:bg-primary-50/40',
            )}
          >
            <div className="aspect-[16/10] w-full shrink-0 bg-gray-100">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt={label} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">—</div>
              )}
            </div>
            <div className="flex items-start gap-1.5 px-2 py-2">
              <span
                className={cn(
                  'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                  selected ? 'border-primary-500 bg-primary-500 text-white' : 'border-gray-300 bg-white',
                )}
              >
                {selected && <CheckIcon className="h-2.5 w-2.5" />}
              </span>
              <span className="min-w-0 whitespace-normal break-words text-xs font-medium leading-snug text-gray-900">
                {label}
              </span>
            </div>
          </Button>
        );
      })}
    </div>
  );
}
