import type { ReactNode } from 'react';
import { Button } from '@cars/ui/components';

interface IconActionProps {
  title: string;
  onClick: () => void;
  variant?: 'ghost' | 'secondary' | 'danger' | 'primary';
  isLoading?: boolean;
  children: ReactNode;
}

/** Compact table action button — icon only, label via title/aria-label on hover. */
export function IconAction({
  title,
  onClick,
  variant = 'ghost',
  isLoading,
  children,
}: IconActionProps) {
  return (
    <Button
      type="button"
      size="icon"
      variant={variant}
      className="h-8 w-8 shrink-0"
      title={title}
      aria-label={title}
      onClick={onClick}
      isLoading={isLoading}
    >
      {isLoading ? null : children}
    </Button>
  );
}
