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
 * Mark: “A” monogram pierced by dual speed streaks — motion-first, not car clipart.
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
        <rect width="32" height="32" rx="8" fill="#ea580c" />
        {/* Left leg of A */}
        <path
          fill="white"
          d="M16 5.8 9.05 24.8H5.9L14.35 5.8H16Z"
        />
        {/* Right leg of A */}
        <path
          fill="white"
          d="M16 5.8h1.65L26.1 24.8h-3.15L16 5.8Z"
        />
        {/* Dual speed streaks */}
        <rect x="4.75" y="13.85" width="22.5" height="2.35" rx="1.15" fill="white" />
        <rect x="4.75" y="17.55" width="22.5" height="2.35" rx="1.15" fill="white" />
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
