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
 * Avtoline brand mark + wordmark — fits the white header (h-16) and orange primary.
 * Mark: rounded tile with a stylized road / horizon line (not a car clipart).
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
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={mark}
        height={mark}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        {...props}
      >
        <rect width="32" height="32" rx="8" fill="#ea580c" />
        <path
          d="M7 20.5c2.2-4.5 6.2-7 9-7s6.8 2.5 9 7"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.95"
        />
        <path
          d="M8 14h16"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.55"
        />
        <circle cx="12.5" cy="21.5" r="1.6" fill="white" />
        <circle cx="19.5" cy="21.5" r="1.6" fill="white" />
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
