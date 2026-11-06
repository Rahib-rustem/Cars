'use client';

import type { ListingDayStats } from '@cars/types';

interface Props {
  days: ListingDayStats[];
  /** Accessible name of the drawing; the table under it carries the same numbers. */
  label: string;
  viewsLabel: string;
  phoneLabel: string;
}

const W = 640;
const H = 220;
const PAD = { top: 12, right: 12, bottom: 28, left: 36 };

/** A rounded-up scale top with 4 even steps (1, 2, 5 × 10ⁿ), so tick labels are values the chart reaches. */
export function niceMax(value: number): number {
  if (value <= 4) return 4;
  const step = value / 4;
  const magnitude = 10 ** Math.floor(Math.log10(step));
  const nice = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= step) ?? 10 * magnitude;
  return nice * 4;
}

/** Views and phone reveals per day — two lines on one scale, no chart library. */
export function DailyStatsChart({ days, label, viewsLabel, phoneLabel }: Props) {
  const top = niceMax(Math.max(0, ...days.map((d) => Math.max(d.views, d.phoneReveals))));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (days.length <= 1 ? innerW / 2 : (i / (days.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const line = (pick: (d: ListingDayStats) => number) =>
    days.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(pick(d)).toFixed(1)}`).join(' ');
  const ticks = [0, 1, 2, 3, 4].map((k) => (top / 4) * k);
  const labelEvery = Math.max(1, Math.ceil(days.length / 7));

  return (
    <figure className="space-y-2">
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="h-auto w-full min-w-[480px]">
          {ticks.map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="stroke-gray-100" strokeWidth={1} />
              <text x={PAD.left - 6} y={y(v) + 4} textAnchor="end" className="fill-gray-400 text-[10px] tabular-nums">
                {v}
              </text>
            </g>
          ))}
          {days.map((d, i) =>
            i % labelEvery === 0 || i === days.length - 1 ? (
              // First/last label anchored inward so the edge dates are not cut off on a phone.
              <text key={d.day} x={x(i)} y={H - 8}
                textAnchor={i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'} className="fill-gray-400 text-[10px] tabular-nums">
                {d.day.slice(8, 10)}.{d.day.slice(5, 7)}
              </text>
            ) : null,
          )}
          <path d={line((d) => d.views)} fill="none" className="stroke-primary-600" strokeWidth={2} strokeLinejoin="round" />
          <path d={line((d) => d.phoneReveals)} fill="none" className="stroke-green-600" strokeWidth={2} strokeLinejoin="round" />
          {days.length > 0 && (
            <>
              <circle cx={x(days.length - 1)} cy={y(days[days.length - 1].views)} r={3.5} className="fill-primary-600" />
              <circle cx={x(days.length - 1)} cy={y(days[days.length - 1].phoneReveals)} r={3.5} className="fill-green-600" />
            </>
          )}
        </svg>
      </div>
      <figcaption className="flex flex-wrap gap-4 text-xs text-gray-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-primary-600" />{viewsLabel}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-4 rounded-full bg-green-600" />{phoneLabel}</span>
      </figcaption>
    </figure>
  );
}
