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
      minLength,
      maxLength,
      ...props
    },
    ref,
  ) => {
    const inputId = id ?? React.useId();
    const length = typeof props.value === 'string' ? props.value.length : 0;
    const nearLimit = typeof maxLength === 'number' && length >= maxLength * 0.9;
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
          minLength={minLength}
          maxLength={maxLength}
          className={cn(
            // text-base on mobile: iOS Safari auto-zooms on focus into any input under 16px.
            'w-full resize-y rounded-lg border bg-white px-3 py-2.5 text-base text-gray-900 placeholder:text-gray-400 sm:text-sm',
            'transition-colors focus:outline-none focus:ring-1 focus:ring-primary-600/40 focus:ring-offset-0 focus:border-primary-600',
            'border-gray-200',
            className
          )}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          aria-invalid={!!error}
          aria-required={required || undefined}
          {...props}
        />
        <div className="flex items-start justify-between gap-2">
          <div>
            {error && <p id={`${inputId}-error`} className="text-xs text-red-600">{error}</p>}
            {hint && !error && <p id={`${inputId}-hint`} className="text-xs text-gray-500">{hint}</p>}
          </div>
          {typeof maxLength === 'number' && (
            <p className={cn('shrink-0 text-xs tabular-nums', nearLimit ? 'text-amber-600' : 'text-gray-400')}>
              {length}/{maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
