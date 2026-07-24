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
 * Mark: a minimal electric-vehicle profile with a single signature light bar.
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
        <rect width="32" height="32" rx="9" fill="#101828" />
        {/* A low, uninterrupted EV profile — one strong silhouette, not a car illustration. */}
        <path
          d="M4.25 21.7v-2.56c0-.87.38-1.7 1.04-2.27l2.2-1.9 2.06-4.1c.36-.72 1.1-1.17 1.9-1.17h9.1c.8 0 1.54.45 1.9 1.17l2.06 4.1 2.2 1.9c.66.57 1.04 1.4 1.04 2.27v2.56H4.25Z"
          fill="#F8FAFC"
        />
        {/* Dark glazing gives the mark its fastback form. */}
        <path
          d="M10.3 14.54 11.8 11.7h8.4l1.5 2.84H10.3Z"
          fill="#253041"
        />
        {/* The accent is a single continuous LED signature, a modern automotive cue. */}
        <path
          d="M7.15 18.72c2.72.87 5.99 1.3 8.85 1.3s6.13-.43 8.85-1.3"
          stroke="#F97316"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      {withWordmark ? (
        <span className={cn('font-extrabold tracking-[-0.04em]', text)}>
          <span className="text-primary-600">Avto</span>
          <span className="text-gray-900">line</span>
        </span>
      ) : null}
    </span>
  );
}
