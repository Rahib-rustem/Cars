import { cn } from '@/design-system';
import type { ReactNode } from 'react';
import { formatGroupedDigits } from '@cars/shared';

interface StatCardProps {
  label: string;
  value: number | string;
  icon:  ReactNode;
  color?: 'blue' | 'green' | 'orange' | 'purple';
}

const COLOR_MAP = {
  blue:   'bg-blue-50   text-blue-600',
  green:  'bg-green-50  text-green-600',
  orange: 'bg-orange-50 text-orange-600',
  purple: 'bg-purple-50 text-purple-600',
};

export function StatCard({ label, value, icon, color = 'blue' }: StatCardProps) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{label}</p>
        <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg', COLOR_MAP[color])}>
          {icon}
        </div>
      </div>
      <p className="mt-3 text-3xl font-bold tabular-nums text-gray-900">
        {typeof value === 'number' ? formatGroupedDigits(value) : value}
      </p>
    </div>
  );
}
