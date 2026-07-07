/**
 * PhoneInput — Azerbaijan phone number input (+994 prefix).
 * App-specific: used in buyer OTP auth and inquiry forms.
 */
'use client';

import { forwardRef } from 'react';
import { cn } from '@cars/ui';

interface PhoneInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  label?: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
}

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ label, error, value, onChange, className, ...props }, ref) => {
    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
      const raw = e.target.value.replace(/\D/g, '');
      onChange(raw ? `+994${raw.slice(3)}` : '');
    }

    const display = value.startsWith('+994') ? value : '';

    return (
      <div className="flex flex-col gap-1.5">
        {label && <label className="text-sm font-medium text-gray-700">{label}</label>}
        <div className="flex h-10 overflow-hidden rounded-lg border border-gray-200 focus-within:border-primary-600 focus-within:ring-2 focus-within:ring-primary-600">
          <span className="flex items-center border-r border-gray-200 bg-gray-50 px-3 text-sm font-medium text-gray-600 select-none">
            🇦🇿 +994
          </span>
          <input
            ref={ref}
            type="tel"
            value={display.replace('+994', '')}
            onChange={handleChange}
            placeholder="50 123 45 67"
            className={cn(
              'flex-1 bg-white px-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none',
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }
);
PhoneInput.displayName = 'PhoneInput';
