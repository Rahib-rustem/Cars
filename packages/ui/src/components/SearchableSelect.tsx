'use client';

import * as React from 'react';
import { cn } from '../cn';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useDismissOnOutside } from '../hooks/useDismissOnOutside';
import { Checkbox } from './Checkbox';
import { Spinner } from './Spinner';
import { CheckIcon, ChevronDownIcon, LocationIcon, SearchIcon, XIcon } from './icons';
import { floatingLabelTextClassName } from './floatingLabel';

export interface SearchableSelectOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface SearchableSelectProps {
  label?: string;
  error?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  options: SearchableSelectOption[];
  value: string | string[];
  onChange: (value: string | string[]) => void;
  multiple?: boolean;
  searchable?: boolean;
  loading?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  /** Outline floating label (uses `label` or `placeholder`). */
  floatingLabel?: boolean;
  /** When set, filtering is server-side — parent should update `options` from API. */
  onSearchChange?: (query: string) => void;
  debounceMs?: number;
}

function normalizeValues(value: string | string[]): string[] {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

export function SearchableSelect({
  label,
  error,
  placeholder = '—',
  searchPlaceholder = 'Axtar…',
  emptyMessage = 'Nəticə tapılmadı',
  options,
  value,
  onChange,
  multiple = false,
  searchable = true,
  loading = false,
  disabled = false,
  clearable = true,
  className,
  floatingLabel = false,
  onSearchChange,
  debounceMs = 300,
}: SearchableSelectProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [highlightIndex, setHighlightIndex] = React.useState(0);
  const debouncedSearch = useDebouncedValue(search, debounceMs);

  const selectedValues = normalizeValues(value);
  const selectedSet = new Set(selectedValues);

  const filteredOptions = React.useMemo(() => {
    if (onSearchChange) return options;
    if (!searchable || !search.trim()) return options;
    const q = search.trim().toLowerCase();
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, onSearchChange, searchable, search]);

  React.useEffect(() => {
    if (onSearchChange) {
      onSearchChange(debouncedSearch.trim());
    }
  }, [debouncedSearch, onSearchChange]);

  useDismissOnOutside(open, rootRef, () => setOpen(false));

  React.useEffect(() => {
    if (open) {
      setHighlightIndex(0);
      setTimeout(() => searchRef.current?.focus(), 0);
    } else {
      setSearch('');
    }
  }, [open]);

  React.useEffect(() => {
    setHighlightIndex((idx) => Math.min(idx, Math.max(filteredOptions.length - 1, 0)));
  }, [filteredOptions.length]);

  const selectedLabels = selectedValues
    .map((v) => options.find((o) => o.value === v)?.label ?? v)
    .filter(Boolean);

  function toggleOption(option: SearchableSelectOption) {
    if (option.disabled) return;

    if (multiple) {
      const next = selectedSet.has(option.value)
        ? selectedValues.filter((v) => v !== option.value)
        : [...selectedValues, option.value];
      onChange(next);
      return;
    }

    onChange(option.value);
    setOpen(false);
  }

  function clearSelection(e: React.MouseEvent) {
    e.stopPropagation();
    onChange(multiple ? [] : '');
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((i) => Math.min(i + 1, filteredOptions.length - 1));
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((i) => Math.max(i - 1, 0));
      return;
    }

    if (e.key === 'Enter' && filteredOptions[highlightIndex]) {
      e.preventDefault();
      toggleOption(filteredOptions[highlightIndex]);
    }
  }

  const floatText = label || placeholder;
  const floated = floatingLabel && (open || selectedLabels.length > 0);

  return (
    <div
      ref={rootRef}
      className={cn('relative flex flex-col', floatingLabel ? 'gap-0' : 'gap-1.5', className)}
    >
      {label && !floatingLabel && (
        <label className="text-sm font-medium text-gray-700">{label}</label>
      )}

      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={floatingLabel ? floatText : undefined}
          onClick={() => !disabled && setOpen((v) => !v)}
          onKeyDown={handleKeyDown}
          className={cn(
            'flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 text-left text-sm',
            'transition-colors focus:outline-none focus:ring-1 focus:ring-primary-600/40 focus:border-primary-600',
            floatingLabel ? (floated ? 'pb-1.5 pt-3' : 'py-2') : 'py-2',
            error ? 'border-red-400' : 'border-gray-200',
            disabled && 'cursor-not-allowed bg-gray-50 opacity-60',
          )}
        >
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            {selectedLabels.length === 0 ? (
              floatingLabel ? (
                <span className="invisible text-sm">-</span>
              ) : (
                <span className="text-gray-400">{placeholder}</span>
              )
            ) : multiple ? (
              selectedLabels.map((text, idx) => (
                <span
                  key={`${text}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700"
                >
                  {text}
                </span>
              ))
            ) : (
              <span className="truncate text-gray-900">{selectedLabels[0]}</span>
            )}
          </span>

          <span className="flex shrink-0 items-center gap-1 text-gray-400">
            {clearable && selectedValues.length > 0 && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Clear"
                className="rounded p-0.5 hover:bg-gray-100 hover:text-gray-600"
                onClick={clearSelection}
              >
                <XIcon size={14} />
              </span>
            )}
            <ChevronDownIcon size={16} className={cn('transition-transform', open && 'rotate-180')} />
          </span>
        </button>

        {floatingLabel ? (
          <span className={floatingLabelTextClassName(floated, { error: !!error, accent: open })} aria-hidden>
            {floatText}
          </span>
        ) : null}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
          {searchable && (
            <div className="border-b border-gray-100 p-2">
              <div className="relative">
                <SearchIcon size={16} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  ref={searchRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={searchPlaceholder}
                  // text-base on mobile: iOS Safari auto-zooms on focus into any input under 16px.
                  className="h-9 w-full rounded-md border border-gray-200 bg-white pl-8 pr-3 text-base focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600/40 sm:text-sm"
                />
              </div>
            </div>
          )}

          <ul role="listbox" aria-multiselectable={multiple} className="max-h-60 overflow-y-auto py-1">
            {loading ? (
              <li className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-gray-500">
                <Spinner className="h-4 w-4" />
              </li>
            ) : filteredOptions.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-gray-500">{emptyMessage}</li>
            ) : (
              filteredOptions.map((option, index) => {
                const selected = selectedSet.has(option.value);
                const highlighted = index === highlightIndex;
                return (
                  <li key={option.value} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      disabled={option.disabled}
                      onMouseEnter={() => setHighlightIndex(index)}
                      onClick={() => toggleOption(option)}
                      className={cn(
                        'flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors',
                        highlighted && 'bg-primary-50',
                        selected && !highlighted && 'bg-gray-50',
                        option.disabled ? 'cursor-not-allowed opacity-50' : 'hover:bg-primary-50',
                      )}
                    >
                      {multiple ? (
                        <Checkbox
                          checked={selected}
                          tabIndex={-1}
                          aria-hidden
                          className="pointer-events-none"
                          onChange={() => undefined}
                        />
                      ) : (
                        <span className="flex h-4 w-4 items-center justify-center">
                          {selected ? <CheckIcon size={14} className="text-primary-600" /> : null}
                        </span>
                      )}

                      {option.icon ? (
                        <span className="shrink-0 text-gray-400">{option.icon}</span>
                      ) : null}

                      <span className={cn('min-w-0 flex-1 truncate', selected && 'font-medium text-gray-900')}>
                        {option.label}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Default city picker — loads options via `loadCities` callback (API-backed). */
export interface CitySelectProps extends Omit<
  SearchableSelectProps,
  'options' | 'onSearchChange' | 'loading' | 'multiple' | 'value' | 'onChange'
> {
  value: string;
  onChange: (value: string) => void;
  loadCities: (search: string) => Promise<Array<{ id: number; name: string; slug: string }>>;
  multiple?: boolean;
  /** Shown inside the dropdown when the cities request fails (never under the field). */
  loadFailedMessage?: string;
}

export function CitySelect({
  value,
  onChange,
  loadCities,
  multiple = false,
  searchPlaceholder,
  emptyMessage,
  loadFailedMessage,
  error: externalError,
  ...props
}: CitySelectProps) {
  const [options, setOptions] = React.useState<SearchableSelectOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const requestId = React.useRef(0);

  const handleSearch = React.useCallback(
    (query: string) => {
      const current = ++requestId.current;
      setLoading(true);
      setLoadError(null);
      loadCities(query)
        .then((cities) => {
          if (current !== requestId.current) return;
          setOptions(
            cities.map((city) => ({
              value: city.name,
              label: city.name,
              icon: <LocationIcon size={16} />,
            })),
          );
        })
        .catch(() => {
          if (current !== requestId.current) return;
          setOptions([]);
          setLoadError(
            loadFailedMessage ?? emptyMessage ?? 'Could not load cities. Please try again later.',
          );
        })
        .finally(() => {
          if (current === requestId.current) setLoading(false);
        });
    },
    [loadCities, emptyMessage, loadFailedMessage],
  );

  React.useEffect(() => {
    handleSearch('');
  }, [handleSearch]);

  return (
    <SearchableSelect
      {...props}
      multiple={multiple}
      value={value}
      onChange={(next) => onChange(Array.isArray(next) ? next[0] ?? '' : next)}
      options={options}
      loading={loading}
      onSearchChange={handleSearch}
      searchPlaceholder={searchPlaceholder}
      emptyMessage={loadError ?? emptyMessage}
      // Load failures stay inside the dropdown — never as a field error under the control.
      error={externalError}
    />
  );
}
