/** How a figure moved against the previous same-length window. */
export type StatsDelta =
  | { kind: 'up' | 'down'; percent: number }
  | { kind: 'same' }
  /** Nothing before, something now — a percentage would be infinite. */
  | { kind: 'new' };

export function statsDelta(current: number, previous: number): StatsDelta {
  if (current === previous) return { kind: 'same' };
  if (previous === 0) return { kind: 'new' };
  const percent = Math.round((Math.abs(current - previous) / previous) * 100);
  return { kind: current > previous ? 'up' : 'down', percent };
}

