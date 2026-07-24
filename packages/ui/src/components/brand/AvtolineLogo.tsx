import type { SVGProps } from 'react';
import { cn } from '../../cn';

type Props = {
  className?: string;
  /** Show wordmark next to the mark (default true). */
  withWordmark?: boolean;
  /** Compact mark-only for tight spaces. */
  size?: 'sm' | 'md' | 'lg';
} & SVGProps<SVGSVGElement>;

/**
 * Avtoline brand mark + wordmark.
 * Mark: a compact performance-car silhouette, designed to remain recognizable at navbar size.
 */
export function AvtolineLogo({
  className,
  withWordmark = true,
  size = 'md',
  ...props
}: Props) {
  const mark = size === 'sm' ? 28 : size === 'lg' ? 40 : 32;
  const text = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-xl';

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={mark}
        height={mark}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        {...props}
      >
        <rect width="32" height="32" rx="9" fill="#111827" />
        <path d="M5 9.25h7.4" stroke="#F97316" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M3.5 12.45h6.2" stroke="#F97316" strokeWidth="1.8" strokeLinecap="round" />
        {/* Sculpted side profile: cabin, hood, body and rear spoiler. */}
        <path
          d="M5.15 20.4v-2.1c0-.68.32-1.32.86-1.73l2.02-1.54 1.77-4.15c.27-.64.9-1.05 1.59-1.05h7.16c.54 0 1.05.25 1.38.68l2.6 3.41 3.46 1.13c.72.24 1.21.91 1.21 1.67v3.68h-2.18a3.24 3.24 0 0 0-6.37 0h-5.34a3.24 3.24 0 0 0-6.37 0H5.15Z"
          fill="#F8FAFC"
        />
        <path
          d="m10.72 14.7 1.24-2.92h2.83v2.92h-4.07Zm5.8 0v-2.92h1.72l2.2 2.92h-3.92Z"
          fill="#334155"
        />
        <path d="M5.15 18.4h22.06" stroke="#CBD5E1" strokeWidth="1.2" />
        {/* Wheels use the accent color so the mark still reads on dark surfaces. */}
        <circle cx="9.12" cy="20.45" r="2.15" fill="#F97316" />
        <circle cx="9.12" cy="20.45" r=".8" fill="#111827" />
        <circle cx="21.92" cy="20.45" r="2.15" fill="#F97316" />
        <circle cx="21.92" cy="20.45" r=".8" fill="#111827" />
        <path d="M25.65 16.7h1.45" stroke="#F97316" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
      {withWordmark ? (
        <span className={cn('font-bold tracking-tight', text)}>
          <span className="text-primary-600">Avto</span>
          <span className="text-gray-900">line</span>
        </span>
      ) : null}
    </span>
  );
}
