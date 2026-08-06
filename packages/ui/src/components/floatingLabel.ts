import { cn } from '../cn';

/** Shared resting → floated label classes (driven by boolean, not peer). */
export function floatingLabelTextClassName(
  floated: boolean,
  opts?: { error?: boolean; accent?: boolean },
) {
  const error = opts?.error;
  const accent = opts?.accent ?? true;
  return cn(
    'pointer-events-none absolute left-2.5 z-[1] max-w-[calc(100%-2.5rem)] truncate px-0.5',
    'origin-left transition-all duration-200 ease-out',
    floated
      ? cn(
          'top-0 -translate-y-1/2 bg-white text-[10px] font-semibold tracking-wide',
          error ? 'text-red-600' : accent ? 'text-primary-700' : 'text-gray-600',
        )
      // gray-500, not -400 — the resting label reads as placeholder text and must hit WCAG AA (4.5:1) on white.
      : 'top-1/2 -translate-y-1/2 text-sm text-gray-500',
  );
}
