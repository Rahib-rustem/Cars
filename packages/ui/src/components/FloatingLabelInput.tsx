import * as React from 'react';
import { cn } from '../cn';

export interface FloatingLabelInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'placeholder'> {
  /** Text that floats to the border on focus / when filled. */
  label: string;
  error?: string;
  /** Extra classes on the outer relative wrapper */
  wrapperClassName?: string;
  /** Trailing control (e.g. chevron) — rendered inside the field on the right. */
  rightIcon?: React.ReactNode;
  /** Leading glyph (e.g. a selected make's logo) — rendered inside the field on the left. */
  leftIcon?: React.ReactNode;
  /** Force floated label (e.g. while a suggest dropdown is open). */
  floatActive?: boolean;
}

/**
 * Outline-style floating label input.
 * Empty + blurred → label sits as a placeholder; focus or value → label shrinks onto the top border.
 */
export const FloatingLabelInput = React.forwardRef<HTMLInputElement, FloatingLabelInputProps>(
  (
    {
      className,
      wrapperClassName,
      label,
      error,
      id,
      required,
      value,
      defaultValue,
      rightIcon,
      leftIcon,
      floatActive = false,
      ...props
    },
    ref,
  ) => {
    const inputId = id ?? React.useId();

    return (
      <div className={cn('relative min-w-0 flex-1', wrapperClassName)}>
        <input
          ref={ref}
          id={inputId}
          value={value}
          defaultValue={defaultValue}
          placeholder=" "
          className={cn(
            // text-base on mobile: iOS Safari auto-zooms on focus into any input under 16px.
            'peer h-10 w-full bg-transparent px-2.5 pt-2.5 text-base text-gray-900 sm:text-sm',
            rightIcon && 'pr-10',
            leftIcon && 'pl-8',
            'rounded-lg border placeholder-transparent',
            'transition-colors focus:outline-none focus:ring-1',
            error
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500/40'
              : 'border-gray-200 focus:border-primary-600 focus:ring-primary-600/40',
            className,
          )}
          aria-invalid={!!error}
          aria-required={required || undefined}
          {...props}
        />
        {leftIcon ? (
          <div className="pointer-events-none absolute left-2.5 top-1/2 z-[1] flex -translate-y-1/2 items-center">
            {leftIcon}
          </div>
        ) : null}
        <label
          htmlFor={inputId}
          className={cn(
            'pointer-events-none absolute left-2 z-[1] max-w-[calc(100%-1rem)] truncate px-0.5',
            rightIcon && 'max-w-[calc(100%-2.75rem)]',
            leftIcon && 'left-8',
            'origin-left transition-all duration-200 ease-out',
            // Resting: centered like a placeholder (gray-500, not -400 — WCAG AA contrast on white)
            'top-1/2 -translate-y-1/2 text-sm text-gray-500',
            // Floated: on the top border
            'peer-focus:top-0 peer-focus:-translate-y-1/2 peer-focus:bg-white',
            'peer-focus:text-[10px] peer-focus:font-semibold peer-focus:tracking-wide peer-focus:text-primary-700',
            'peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:-translate-y-1/2',
            'peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:text-[10px]',
            'peer-[:not(:placeholder-shown)]:font-semibold peer-[:not(:placeholder-shown)]:tracking-wide',
            'peer-[:not(:placeholder-shown)]:text-gray-600',
            floatActive &&
              'top-0 -translate-y-1/2 bg-white text-[10px] font-semibold tracking-wide text-primary-700',
            error && 'peer-focus:text-red-600 peer-[:not(:placeholder-shown)]:text-red-600',
            error && floatActive && 'text-red-600',
          )}
        >
          {label}
          {required ? <span className="ml-0.5 text-red-500">*</span> : null}
        </label>
        {rightIcon ? (
          <div className="absolute right-1.5 top-1/2 z-[1] flex -translate-y-1/2 items-center">{rightIcon}</div>
        ) : null}
        {error ? (
          <p className="mt-1 text-xs text-red-600" id={`${inputId}-error`}>
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);
FloatingLabelInput.displayName = 'FloatingLabelInput';
