import { cn } from '../cn';

export interface AlertProps {
  variant?: 'error' | 'success' | 'warning' | 'info';
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const STYLES = {
  error:   { wrapper: 'bg-red-50 border-red-200 text-red-700',   icon: '✕' },
  success: { wrapper: 'bg-green-50 border-green-200 text-green-700', icon: '✓' },
  warning: { wrapper: 'bg-amber-50 border-amber-200 text-amber-700', icon: '!' },
  info:    { wrapper: 'bg-blue-50 border-blue-200 text-blue-700',  icon: 'i' },
} as const;

export function Alert({ variant = 'error', title, children, className }: AlertProps) {
  const s = STYLES[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex gap-2.5 rounded-lg border px-3 py-2.5 text-sm',
        s.wrapper,
        className
      )}
    >
      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-current/20 text-[10px] font-bold">
        {s.icon}
      </span>
      <div className="flex-1">
        {title && <p className="font-medium">{title}</p>}
        {/* A div, not a <p>: callers pass their own <p>s (two-line warnings), and <p> inside <p>
            is invalid HTML — React threw a hydration error on /account/profile (2026-11-23). */}
        <div className={title ? 'mt-0.5 opacity-90' : ''}>{children}</div>
      </div>
    </div>
  );
}
