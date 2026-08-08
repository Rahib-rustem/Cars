'use client';

import * as React from 'react';
import { cn } from '../cn';
import { ClockIcon } from './icons';

export interface WorkingHoursPickerLabels {
  from: string;
  to: string;
  select: string;
}

export interface WorkingHoursPickerProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
  labels: WorkingHoursPickerLabels;
}

const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const hours = String(Math.floor(i / 2)).padStart(2, '0');
  const minutes = i % 2 === 0 ? '00' : '30';
  return `${hours}:${minutes}`;
});

/** Parses "HH:MM - HH:MM" (the only shape this picker ever writes) back into its two times. */
function parse(value: string): { from: string; to: string } {
  const match = /^(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})$/.exec(value.trim());
  return match ? { from: match[1], to: match[2] } : { from: '', to: '' };
}

const selectClass =
  'h-11 min-w-0 flex-1 rounded-lg border-0 bg-transparent px-1 text-base text-gray-900 ' +
  'focus:outline-none focus:ring-0 sm:text-sm disabled:cursor-not-allowed disabled:text-gray-400';

/**
 * Structured open/close time picker — one grouped pill instead of two disconnected dropdowns.
 * Keeps from/to as local state so a single-sided pick stays visible while the other is still
 * unset (only committing a value upstream once both sides are chosen).
 */
export function WorkingHoursPicker({ value, onChange, disabled, error, labels }: WorkingHoursPickerProps) {
  const [from, setFrom] = React.useState(() => parse(value).from);
  const [to, setTo] = React.useState(() => parse(value).to);

  const optionEls = React.useMemo(
    () => TIME_OPTIONS.map((time) => (
      <option key={time} value={time}>{time}</option>
    )),
    [],
  );

  function update(nextFrom: string, nextTo: string) {
    setFrom(nextFrom);
    setTo(nextTo);
    onChange(nextFrom && nextTo ? `${nextFrom} - ${nextTo}` : '');
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div
        className={cn(
          'flex items-center gap-1.5 rounded-xl border bg-white pl-3 pr-2 transition-colors',
          error ? 'border-red-300' : 'border-gray-200 focus-within:border-primary-600',
          disabled && 'bg-gray-50',
        )}
      >
        <ClockIcon size={16} className="shrink-0 text-gray-400" />
        <select
          aria-label={labels.from}
          value={from}
          onChange={(e) => update(e.target.value, to)}
          disabled={disabled}
          className={selectClass}
        >
          <option value="">{labels.select}</option>
          {optionEls}
        </select>
        <span className="shrink-0 text-gray-300">—</span>
        <select
          aria-label={labels.to}
          value={to}
          onChange={(e) => update(from, e.target.value)}
          disabled={disabled}
          className={selectClass}
        >
          <option value="">{labels.select}</option>
          {optionEls}
        </select>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
