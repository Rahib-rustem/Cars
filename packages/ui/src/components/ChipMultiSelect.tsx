'use client';

import * as React from 'react';
import { cn } from '../cn';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { Spinner } from './Spinner';
import { CarIcon, XIcon } from './icons';

export interface ChipMultiSelectOption {
  value: string;
  label: string;
  /** Optional logo/image URL shown on chips and suggestions. */
  logoUrl?: string | null;
  disabled?: boolean;
}

export interface ChipMultiSelectProps {
  label?: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  emptyMessage?: string;
  options: ChipMultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Looks like a normal text input. Suggestions appear only while typing;
 * picking one adds a chip inside the field.
 */
export function ChipMultiSelect({
  label,
  hint,
  error,
  placeholder = '—',
  emptyMessage = 'Nəticə tapılmadı',
  options,
  value,
  onChange,
  loading = false,
  disabled = false,
  className,
}: ChipMultiSelectProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [query, setQuery] = React.useState('');
  const [highlightIndex, setHighlightIndex] = React.useState(0);
  const debouncedQuery = useDebouncedValue(query, 120);

  const selectedSet = React.useMemo(() => new Set(value), [value]);

  const selectedOptions = React.useMemo(
    () =>
      value.map((v) => options.find((o) => o.value === v) ?? { value: v, label: v }),
    [value, options],
  );

  const queryText = debouncedQuery.trim().toLowerCase();
  const showSuggestions = queryText.length > 0 && !disabled;

  const suggestions = React.useMemo(() => {
    if (!queryText) return [];
    return options
      .filter((o) => !selectedSet.has(o.value) && !o.disabled)
      .filter((o) => o.label.toLowerCase().includes(queryText))
      .slice(0, 20);
  }, [options, selectedSet, queryText]);

  React.useEffect(() => {
    setHighlightIndex(0);
  }, [suggestions]);

  React.useEffect(() => {
    if (!showSuggestions) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSuggestions]);

  function addOption(option: ChipMultiSelectOption) {
    if (option.disabled || selectedSet.has(option.value)) return;
    onChange([...value, option.value]);
    setQuery('');
    inputRef.current?.focus();
  }

  function removeValue(remove: string) {
    onChange(value.filter((v) => v !== remove));
    inputRef.current?.focus();
  }

  function OptionLogo({ option, size = 16 }: { option: ChipMultiSelectOption; size?: number }) {
    if (option.logoUrl) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={option.logoUrl}
          alt=""
          className="shrink-0 rounded object-contain"
          style={{ width: size, height: size }}
        />
      );
    }
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded bg-gray-100 text-gray-400"
        style={{ width: size, height: size }}
      >
        <CarIcon size={Math.max(10, Math.round(size * 0.65))} />
      </span>
    );
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !query && value.length > 0) {
      e.preventDefault();
      removeValue(value[value.length - 1]);
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setQuery('');
      return;
    }

    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIndex((i) => Math.min(i + 1, suggestions.length - 1));
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIndex((i) => Math.max(i - 1, 0));
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const option = suggestions[highlightIndex];
      if (option) addOption(option);
    }
  }

  return (
    <div ref={rootRef} className={cn('relative flex flex-col gap-1.5', className)}>
      {label ? <label className="text-sm font-medium text-gray-700">{label}</label> : null}
      {hint && !error ? <p className="text-xs text-gray-500">{hint}</p> : null}

      <div
        className={cn(
          'flex min-h-10 w-full cursor-text flex-wrap items-center gap-1.5 rounded-lg border bg-white px-2.5 py-1.5',
          'transition-colors focus-within:border-primary-600 focus-within:ring-1 focus-within:ring-primary-600/40',
          error ? 'border-red-400' : 'border-gray-200',
          disabled && 'cursor-not-allowed bg-gray-50 opacity-60',
        )}
        onClick={() => {
          if (!disabled) inputRef.current?.focus();
        }}
      >
        {selectedOptions.map((option) => (
          <span
            key={option.value}
            className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700"
          >
            <OptionLogo option={option} size={16} />
            <span className="truncate">{option.label}</span>
            {!disabled ? (
              <button
                type="button"
                className="rounded p-0.5 text-primary-500 hover:bg-primary-100 hover:text-primary-800"
                aria-label={`Remove ${option.label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  removeValue(option.value);
                }}
              >
                <XIcon size={12} />
              </button>
            ) : null}
          </span>
        ))}

        <input
          ref={inputRef}
          type="text"
          value={query}
          disabled={disabled}
          placeholder={selectedOptions.length === 0 ? placeholder : ''}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          // text-base on mobile: iOS Safari auto-zooms on focus into any input under 16px.
          className="min-w-[8rem] flex-1 border-0 bg-transparent py-1 text-base text-gray-900 outline-none placeholder:text-gray-400 sm:text-sm"
          aria-autocomplete="list"
          aria-expanded={showSuggestions}
          role="combobox"
        />
      </div>

      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      {showSuggestions ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
          <ul role="listbox" className="max-h-60 overflow-y-auto py-1">
            {loading ? (
              <li className="flex items-center justify-center gap-2 px-3 py-6 text-sm text-gray-500">
                <Spinner className="h-4 w-4" />
              </li>
            ) : suggestions.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-gray-500">{emptyMessage}</li>
            ) : (
              suggestions.map((option, index) => {
                const highlighted = index === highlightIndex;
                return (
                  <li key={option.value} role="option">
                    <button
                      type="button"
                      onMouseEnter={() => setHighlightIndex(index)}
                      onClick={() => addOption(option)}
                      className={cn(
                        'flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors',
                        highlighted ? 'bg-primary-50 text-primary-800' : 'text-gray-800 hover:bg-primary-50',
                      )}
                    >
                      <OptionLogo option={option} size={22} />
                      <span className="min-w-0 truncate">{option.label}</span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
