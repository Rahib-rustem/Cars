import type { ReactNode } from 'react';
import { t } from '@/shared/utils/t';

interface BulkActionBarProps {
  count: number;
  children: ReactNode;
}

export function BulkActionBar({ count, children }: BulkActionBarProps) {
  if (count === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-sm font-medium text-primary-800">
        {t('table.selected', { count: String(count) })}
      </span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
