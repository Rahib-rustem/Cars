'use client';

import * as React from 'react';
import { cn } from '../cn';

export interface RadioProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
}

export const Radio = React.forwardRef<HTMLInputElement, RadioProps>(
  ({ className, label, id, ...props }, ref) => {
    const inputId = id ?? React.useId();

    return (
      <label
        htmlFor={inputId}
        className={cn(
          'inline-flex cursor-pointer items-center gap-2',
          props.disabled && 'cursor-not-allowed opacity-50',
          className,
        )}
      >
        <input
          ref={ref}
          id={inputId}
          type="radio"
          className="h-4 w-4 border-gray-300 text-primary-600 focus:ring-primary-500"
          {...props}
        />
        {label != null && <span className="text-sm text-gray-700">{label}</span>}
      </label>
    );
  },
);
Radio.displayName = 'Radio';

interface RadioGroupContextValue {
  name: string;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
}

const RadioGroupContext = React.createContext<RadioGroupContextValue | null>(null);

export interface RadioGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  name: string;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
}

export function RadioGroup({
  name,
  value,
  onValueChange,
  disabled,
  className,
  children,
  ...props
}: RadioGroupProps) {
  return (
    <RadioGroupContext.Provider value={{ name, value, onValueChange, disabled }}>
      <div role="radiogroup" className={cn('space-y-2', className)} {...props}>
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
}

/** Radio that reads name/value/disabled from a parent RadioGroup when present. */
export const RadioGroupItem = React.forwardRef<HTMLInputElement, RadioProps>(
  ({ value, onChange, disabled, name, checked, ...props }, ref) => {
    const group = React.useContext(RadioGroupContext);
    const itemValue = value != null ? String(value) : undefined;

    return (
      <Radio
        ref={ref}
        name={name ?? group?.name}
        value={value}
        checked={checked ?? (group?.value != null && itemValue != null ? group.value === itemValue : undefined)}
        disabled={disabled ?? group?.disabled}
        onChange={(e) => {
          onChange?.(e);
          if (itemValue != null) group?.onValueChange?.(itemValue);
        }}
        {...props}
      />
    );
  },
);
RadioGroupItem.displayName = 'RadioGroupItem';
