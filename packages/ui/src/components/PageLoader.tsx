import { Spinner } from './Spinner';
import { cn } from '../cn';

interface PageLoaderProps {
  /** Message shown below the spinner */
  text?: string;
  className?: string;
}

/** Full-area centered loading state. Use instead of inline <Spinner> divs. */
export function PageLoader({ text, className }: PageLoaderProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 py-24', className)}>
      <Spinner size={32} />
      {text && <p className="text-sm text-gray-400">{text}</p>}
    </div>
  );
}
