'use client';

import * as React from 'react';
import { cn } from '../cn';
import { ChevronDownIcon } from './icons';
import { floatingLabelTextClassName } from './floatingLabel';

export interface FloatingLabelSelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  /** Floating label (also used as empty-state text). */
  label: string;
  options: { value: string; label: string }[];
  error?: string;
  /** When false, omit the blank option (required / always-valued fields). Default true. */
  allowEmpty?: boolean;
}

/**
 * Native select with outline floating label — same motion as FloatingLabelInput.
 */
export const FloatingLabelSelect = React.forwardRef<HTMLSelectElement, FloatingLabelSelectProps>(
  (
    {
      className,
      label,
      options,
      error,
      id,
      required,
      value,
      defaultValue,
      onFocus,
      onBlur,
      allowEmpty = true,
      ...props
    },
    ref,
  ) => {
    const selectId = id ?? React.useId();
    const [focused, setFocused] = React.useState(false);
    const current = value ?? defaultValue ?? '';
    const hasValue = String(current).length > 0;
    const floated = focused || hasValue;

    return (
      <div className="relative min-w-0 w-full">
        <select
          ref={ref}
          id={selectId}
          value={value}
          defaultValue={defaultValue}
          required={required}
          aria-invalid={!!error}
          aria-required={required || undefined}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={cn(
            // text-base on mobile: iOS Safari auto-zooms on focus into any input under 16px.
            'h-10 w-full appearance-none rounded-lg border bg-white py-0 pl-3 pr-9 text-base text-gray-900 sm:text-sm',
            'transition-colors focus:outline-none focus:ring-1',
            floated ? 'pt-2.5' : 'pt-0',
            !hasValue && 'text-transparent',
            error
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500/40'
              : 'border-gray-200 focus:border-primary-600 focus:ring-primary-600/40',
            className,
          )}
          {...props}
        >
          {allowEmpty ? <option value="" /> : null}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <label htmlFor={selectId} className={floatingLabelTextClassName(floated, { error: !!error, accent: focused })}>
          {label}
          {required ? <span className="ml-0.5 text-red-500">*</span> : null}
        </label>
        <ChevronDownIcon
          size={16}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
          aria-hidden
        />
        {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
      </div>
    );
  },
);
FloatingLabelSelect.displayName = 'FloatingLabelSelect';
