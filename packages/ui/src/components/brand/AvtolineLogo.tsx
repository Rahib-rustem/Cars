import { cn } from '../../cn';

type Props = {
  className?: string;
  /** Compact mark-only for tight spaces. */
  size?: 'sm' | 'md' | 'lg';
};

/** Avtoline wordmark — text only. */
export function AvtolineLogo({ className, size = 'md' }: Props) {
  const text = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-xl';

  return (
    <span className={cn('inline-flex items-center font-extrabold tracking-[-0.04em]', text, className)}>
      <span className="text-primary-600">Avto</span>
      <span className="text-gray-900">line</span>
    </span>
  );
}
