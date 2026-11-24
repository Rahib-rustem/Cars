import { cn } from '../cn';

export interface FilterOption<T extends string = string> {
  value: T;
  label: string;
}

interface FilterPillsProps<T extends string = string> {
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Pill-style filter group — used for status filters, category tabs, etc.
 * Active pill uses primary color; inactive uses secondary style.
 *
 * Below sm the pills stay on ONE row that scrolls sideways (scrollbar hidden, same as
 * CarFilters' chip row); sm+ they wrap as before. Wrapping on a phone stacked 8 pills of
 * different widths over 3–4 ragged rows (mobile audit 2026-11-23: "qarışıq, zibilliyə oxşayır").
 */
export function FilterPills<T extends string = string>({
  options, value, onChange, className,
}: FilterPillsProps<T>) {
  return (
    <div
      className={cn(
        'flex min-w-0 max-w-full gap-2 overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden',
        className,
      )}
      role="group"
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            'shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600',
            value === opt.value
              ? 'bg-primary-600 text-white shadow-sm'
              : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
          )}
          aria-pressed={value === opt.value}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
