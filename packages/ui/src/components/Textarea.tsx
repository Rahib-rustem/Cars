import * as React from 'react';
import { cn } from '../cn';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      label,
      error,
      hint,
      id,
      required,
      minLength: _minLength,
      maxLength: _maxLength,
      ...props
    },
    ref,
  ) => {
    const inputId = id ?? React.useId();
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-gray-700">
            {label}
            {required && <span className="ml-1 text-red-500">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          rows={props.rows ?? 4}
          className={cn(
            // text-base on mobile: iOS Safari auto-zooms on focus into any input under 16px.
            'w-full resize-y rounded-lg border bg-white px-3 py-2.5 text-base text-gray-900 placeholder:text-gray-400 sm:text-sm',
            'transition-colors focus:outline-none focus:ring-1 focus:ring-primary-600/40 focus:ring-offset-0 focus:border-primary-600',
            error ? 'border-red-400' : 'border-gray-200',
            className
          )}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          aria-invalid={!!error}
          aria-required={required || undefined}
          {...props}
        />
        {error && <p id={`${inputId}-error`} className="text-xs text-red-600">{error}</p>}
        {hint && !error && <p id={`${inputId}-hint`} className="text-xs text-gray-500">{hint}</p>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
