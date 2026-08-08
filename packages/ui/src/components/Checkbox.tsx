'use client';

import * as React from 'react';
import { cn } from '../cn';
import { CheckIcon } from './icons';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  indeterminate?: boolean;
}

/** Custom-drawn box (native input stays for a11y/forms, visually hidden) — plain browser checkboxes read as an afterthought. */
export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, indeterminate, id, checked, disabled, ...props }, ref) => {
    const inputId = id ?? React.useId();
    const innerRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => innerRef.current!);

    React.useEffect(() => {
      if (innerRef.current) {
        innerRef.current.indeterminate = !!indeterminate;
      }
    }, [indeterminate]);

    return (
      <label
        htmlFor={inputId}
        className={cn(
          'inline-flex items-center gap-2.5',
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
          className,
        )}
      >
        <span className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center">
          <input
            ref={innerRef}
            id={inputId}
            type="checkbox"
            checked={checked}
            disabled={disabled}
            className="peer absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-md border border-gray-300 bg-white transition-colors checked:border-primary-600 checked:bg-primary-600 indeterminate:border-primary-600 indeterminate:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600/40 focus-visible:ring-offset-1 disabled:cursor-not-allowed"
            {...props}
          />
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-white opacity-0 transition-opacity peer-checked:opacity-100 peer-indeterminate:opacity-100">
            {indeterminate ? (
              <span className="h-0.5 w-2.5 rounded-full bg-white" />
            ) : (
              <CheckIcon size={13} strokeWidth={3} />
            )}
          </span>
        </span>
        {label != null && <span className="text-sm text-gray-700">{label}</span>}
      </label>
    );
  },
);
Checkbox.displayName = 'Checkbox';
