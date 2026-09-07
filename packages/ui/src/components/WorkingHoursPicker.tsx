'use client';

import * as React from 'react';
import { cn } from '../cn';
import { Checkbox } from './Checkbox';
import { CalendarIcon, ClockIcon } from './icons';

export interface WorkingHoursPickerLabels {
  from: string;
  to: string;
  select: string;
  /** Label for the "start day" select — mirrors `from`/`to` but for the day-of-week range. */
  dayFrom: string;
  /** Label for the "end day" select. */
  dayTo: string;
  /** "Every day" shortcut — ticking it means Mon–Sun and locks the day selects. */
  everyDay: string;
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

/** Monday-first week order — matches how "Bazar ertəsi → Cümə" (Mon-Fri) style ranges read
 * naturally in AZ. */
const DAY_KEYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] as const;
type DayKey = (typeof DAY_KEYS)[number];

/** The picker originally wrote short abbreviations (B.e, Ç.a, Ç, C.a, C, Ş, B) before switching
 * to full day names — kept only so values already saved in that shape still parse back into the
 * right day chips instead of silently losing the selection. Never used for new output. */
const LEGACY_AZ_DAY_ABBREVIATIONS = ['B.e', 'Ç.a', 'Ç', 'C.a', 'C', 'Ş', 'B'];

/** A plain hyphen reads ambiguously once day names are full multi-word text (e.g. "Çərşənbə
 * axşamı-Cümə axşamı") — an arrow makes the start/end of the range unmistakable at a glance. */
const RANGE_ARROW = '→';

/** Runs of selected days collapse into "First → Last" (contiguous) or "First, Third" (gaps),
 * e.g. Mon-Fri -> "Bazar ertəsi → Cümə", Mon+Wed+Fri -> "Bazar ertəsi, Çərşənbə, Cümə". */
function formatDays(days: DayKey[], dayLabels: string[]): string {
  const indices = days.map((d) => DAY_KEYS.indexOf(d)).sort((a, b) => a - b);
  const runs: [number, number][] = [];
  for (const i of indices) {
    const last = runs[runs.length - 1];
    if (last && i === last[1] + 1) last[1] = i;
    else runs.push([i, i]);
  }
  return runs
    .map(([start, end]) => (start === end ? dayLabels[start] : `${dayLabels[start]} ${RANGE_ARROW} ${dayLabels[end]}`))
    .join(', ');
}

/** Reverses formatDays: expands "Bazar ertəsi → Cümə, Şənbə" (or a legacy value saved with the
 * old hyphen-abbreviation shape, e.g. "B.e-C") back into the set of day keys it represents. */
function parseDays(text: string, dayLabels: string[]): DayKey[] {
  const labelToIndex = new Map<string, number>();
  dayLabels.forEach((label, i) => labelToIndex.set(label, i));
  LEGACY_AZ_DAY_ABBREVIATIONS.forEach((label, i) => {
    if (!labelToIndex.has(label)) labelToIndex.set(label, i);
  });
  const days = new Set<DayKey>();
  for (const part of text.split(',').map((p) => p.trim()).filter(Boolean)) {
    const rangeParts = part.includes(RANGE_ARROW) ? part.split(RANGE_ARROW) : part.split('-');
    const [fromLabel, toLabel] = rangeParts.map((p) => p.trim());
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

/** Widest span of a (possibly non-contiguous, from an older save) day set — a "from day/to day"
 * pair of selects can only ever express one contiguous range, so loading collapses to its span. */
function dayRangeIndices(days: DayKey[]): { fromIndex: number | null; toIndex: number | null } {
  if (days.length === 0) return { fromIndex: null, toIndex: null };
  const indices = days.map((d) => DAY_KEYS.indexOf(d));
  return { fromIndex: Math.min(...indices), toIndex: Math.max(...indices) };
}

/**
 * Structured day-range + open/close time picker. Both rows follow the same "from/to select"
 * shape — days first (which days it's open), then hours — and keep local state so a partial
 * pick doesn't commit upstream until the value is a complete "<days> | HH:MM - HH:MM" string.
 */
export function WorkingHoursPicker({ value, onChange, disabled, error, labels }: WorkingHoursPickerProps) {
  const dayLabels = labels.days;
  const initialRange = React.useMemo(() => dayRangeIndices(parse(value, dayLabels).days), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [fromDayIndex, setFromDayIndex] = React.useState<number | null>(initialRange.fromIndex);
  const [toDayIndex, setToDayIndex] = React.useState<number | null>(initialRange.toIndex);
  const [from, setFrom] = React.useState(() => parse(value, dayLabels).from);
  const [to, setTo] = React.useState(() => parse(value, dayLabels).to);

  const optionEls = React.useMemo(
    () => TIME_OPTIONS.map((time) => (
      <option key={time} value={time}>{time}</option>
    )),
    [],
  );

  function commit(nextFromDay: number | null, nextToDay: number | null, nextFrom: string, nextTo: string) {
    setFromDayIndex(nextFromDay);
    setToDayIndex(nextToDay);
    setFrom(nextFrom);
    setTo(nextTo);
    const nextDays = nextFromDay != null && nextToDay != null
      ? DAY_KEYS.slice(nextFromDay, nextToDay + 1)
      : [];
    onChange(
      nextDays.length > 0 && nextFrom && nextTo
        ? `${formatDays(nextDays, dayLabels)} | ${nextFrom} - ${nextTo}`
        : '',
    );
  }

  function handleFromDayChange(raw: string) {
    const idx = raw === '' ? null : Number(raw);
    // Keep the range valid — an end day earlier in the week than the new start day makes no
    // sense, so it follows the start day forward instead of silently going stale.
    const nextToDay = idx != null && toDayIndex != null && toDayIndex < idx ? idx : toDayIndex;
    commit(idx, nextToDay, from, to);
  }

  function handleToDayChange(raw: string) {
    commit(fromDayIndex, raw === '' ? null : Number(raw), from, to);
  }

  const everyDay = fromDayIndex === 0 && toDayIndex === DAY_KEYS.length - 1;

  return (
    <div className="flex flex-col gap-1.5">
      <Checkbox
        className="w-fit"
        checked={everyDay}
        disabled={disabled}
        onChange={(e) =>
          e.target.checked
            ? commit(0, DAY_KEYS.length - 1, from, to)
            : commit(null, null, from, to)
        }
        label={labels.everyDay}
      />
      <div
        className={cn(
          'flex items-center gap-1.5 rounded-xl border bg-white pl-3 pr-2 transition-colors',
          error ? 'border-red-300' : 'border-gray-200 focus-within:border-primary-600',
          (disabled || everyDay) && 'bg-gray-50',
        )}
      >
        <CalendarIcon size={16} className="shrink-0 text-gray-400" />
        <select
          aria-label={labels.dayFrom}
          value={fromDayIndex ?? ''}
          onChange={(e) => handleFromDayChange(e.target.value)}
          disabled={disabled || everyDay}
          className={selectClass}
        >
          <option value="">{labels.select}</option>
          {DAY_KEYS.map((_, i) => (
            <option key={i} value={i}>{dayLabels[i]}</option>
          ))}
        </select>
        <span className="shrink-0 text-gray-300">—</span>
        <select
          aria-label={labels.dayTo}
          value={toDayIndex ?? ''}
          onChange={(e) => handleToDayChange(e.target.value)}
          disabled={disabled || everyDay}
          className={selectClass}
        >
          <option value="">{labels.select}</option>
          {DAY_KEYS.map((_, i) => (
            <option key={i} value={i} disabled={fromDayIndex != null && i < fromDayIndex}>
              {dayLabels[i]}
            </option>
          ))}
        </select>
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
          onChange={(e) => commit(fromDayIndex, toDayIndex, e.target.value, to)}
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
          onChange={(e) => commit(fromDayIndex, toDayIndex, from, e.target.value)}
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
