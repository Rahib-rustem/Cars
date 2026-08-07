/**
 * PhoneInput — Azerbaijan phone number input (+994 prefix).
 * App-specific: used in buyer OTP auth and inquiry forms.
 */
'use client';

import { forwardRef } from 'react';
import { cn } from '../../utils/cn';

interface PhoneInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  label?: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  /** Local-digit placeholder — pass via t('auth.phone.placeholder') from callers. */
  placeholder?: string;
}

function normalizeLocalDigits(input: string): string {
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('994')) digits = digits.slice(3);
  return digits.slice(0, 9);
}

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  (
    {
      label,
      error,
      value,
      onChange,
      className,
      required,
      placeholder,
      pattern: _pattern,
      minLength: _minLength,
      maxLength: _maxLength,
      ...props
    },
    ref,
  ) => {
    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
      const local = normalizeLocalDigits(e.target.value);
      onChange(local ? `+994${local}` : '');
    }

    const display = value.startsWith('+994') ? value.slice(4) : '';

    return (
      <div className="flex flex-col gap-1.5">
        {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
        <div className="flex h-10 overflow-hidden rounded-lg border border-gray-200 focus-within:border-primary-600 focus-within:ring-1 focus-within:ring-primary-600/40">
          <span className="flex items-center border-r border-gray-200 bg-gray-50 px-3 text-sm font-medium text-gray-600 select-none">
            🇦🇿 +994
          </span>
          <input
            ref={ref}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            value={display}
            onChange={handleChange}
            placeholder={placeholder}
            className={cn(
              // text-base on mobile: iOS Safari auto-zooms on focus into any input under 16px.
              'flex-1 bg-white px-3 text-base text-gray-900 placeholder:text-gray-400 focus:outline-none sm:text-sm',
              className,
            )}
            aria-invalid={!!error}
            aria-required={required || undefined}
            {...props}
          />
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  },
);
PhoneInput.displayName = 'PhoneInput';
