'use client';

import * as React from 'react';
import { cn } from '../cn';
import { ClockIcon } from './icons';

export interface WorkingHoursPickerLabels {
  from: string;
  to: string;
  select: string;
  days: string[];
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

/** Monday-first week order — matches how "B.e-C" (Mon-Fri) style ranges read naturally in AZ. */
const DAY_KEYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;
type DayKey = (typeof DAY_KEYS)[number];

/** Runs of selected days collapse into "First-Last" (contiguous) or "First, Third" (gaps),
 * e.g. Mon-Fri -> "B.e-C", Mon+Wed+Fri -> "B.e, Ç, C". */
function formatDays(days: DayKey[], dayLabels: string[]): string {
  const indices = days.map((d) => DAY_KEYS.indexOf(d)).sort((a, b) => a - b);
  const runs: [number, number][] = [];
  for (const i of indices) {
    const last = runs[runs.length - 1];
    if (last && i === last[1] + 1) last[1] = i;
    else runs.push([i, i]);
  }
  return runs
    .map(([start, end]) => (start === end ? dayLabels[start] : `${dayLabels[start]}-${dayLabels[end]}`))
    .join(', ');
}

/** Reverses formatDays: expands "B.e-C, Ş" back into the set of day keys it represents. */
function parseDays(text: string, dayLabels: string[]): DayKey[] {
  const labelToIndex = new Map(dayLabels.map((label, i) => [label, i]));
  const days = new Set<DayKey>();
  for (const part of text.split(',').map((p) => p.trim()).filter(Boolean)) {
    const [fromLabel, toLabel] = part.split('-').map((p) => p.trim());
    const fromIndex = labelToIndex.get(fromLabel);
    const toIndex = toLabel ? labelToIndex.get(toLabel) : fromIndex;
    if (fromIndex === undefined || toIndex === undefined) continue;
    for (let i = fromIndex; i <= toIndex; i += 1) days.add(DAY_KEYS[i]);
  }
  return DAY_KEYS.filter((d) => days.has(d));
}

/** Parses the picker's own "<days> | HH:MM - HH:MM" shape, and falls back to reading a bare
 * legacy "HH:MM - HH:MM" (written before day selection existed) with no days pre-selected. */
function parse(value: string, dayLabels: string[]): { days: DayKey[]; from: string; to: string } {
  const withDays = /^(.*)\|\s*(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})\s*$/.exec(value.trim());
  if (withDays) {
    return { days: parseDays(withDays[1], dayLabels), from: withDays[2], to: withDays[3] };
  }
  const legacy = /^(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})$/.exec(value.trim());
  if (legacy) return { days: [], from: legacy[1], to: legacy[2] };
  return { days: [], from: '', to: '' };
}

const selectClass =
  'h-11 min-w-0 flex-1 rounded-lg border-0 bg-transparent px-1 text-base text-gray-900 ' +
  'focus:outline-none focus:ring-0 sm:text-sm disabled:cursor-not-allowed disabled:text-gray-400';

/**
 * Structured open/close time + day-of-week picker. Keeps from/to/days as local state so a
 * partial pick (e.g. days chosen but times not yet) stays visible without committing upstream
 * until the value is a complete "<days> | HH:MM - HH:MM" string.
 */
export function WorkingHoursPicker({ value, onChange, disabled, error, labels }: WorkingHoursPickerProps) {
  const dayLabels = labels.days;
  const [days, setDays] = React.useState<DayKey[]>(() => parse(value, dayLabels).days);
  const [from, setFrom] = React.useState(() => parse(value, dayLabels).from);
  const [to, setTo] = React.useState(() => parse(value, dayLabels).to);

  const optionEls = React.useMemo(
    () => TIME_OPTIONS.map((time) => (
      <option key={time} value={time}>{time}</option>
    )),
    [],
  );

  function commit(nextDays: DayKey[], nextFrom: string, nextTo: string) {
    setDays(nextDays);
    setFrom(nextFrom);
    setTo(nextTo);
    onChange(
      nextDays.length > 0 && nextFrom && nextTo
        ? `${formatDays(nextDays, dayLabels)} | ${nextFrom} - ${nextTo}`
        : '',
    );
  }

  function toggleDay(day: DayKey) {
    const next = days.includes(day) ? days.filter((d) => d !== day) : DAY_KEYS.filter((d) => d === day || days.includes(d));
    commit(next, from, to);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap gap-1">
        {DAY_KEYS.map((day, i) => {
          const active = days.includes(day);
          return (
            <button
              key={day}
              type="button"
              disabled={disabled}
              onClick={() => toggleDay(day)}
              aria-pressed={active}
              className={cn(
                'h-8 min-w-[2.25rem] rounded-md border px-2 text-xs font-medium transition-colors',
                active
                  ? 'border-primary-600 bg-primary-600 text-white'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-primary-300',
                disabled && 'cursor-not-allowed opacity-60',
              )}
            >
              {dayLabels[i]}
            </button>
          );
        })}
      </div>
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
          onChange={(e) => commit(days, e.target.value, to)}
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
          onChange={(e) => commit(days, from, e.target.value)}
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
