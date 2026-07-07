import { Card, CardBody } from '@cars/ui/components';
import type { ReactNode } from 'react';

interface KpiCardProps {
  label: string;
  value: number | string;
  sub?: string;
  icon?: ReactNode;
  trend?: { value: number; label: string };
}

/** Statistics KPI card used on Dashboard and Statistics pages. */
export function KpiCard({ label, value, sub, icon, trend }: KpiCardProps) {
  return (
    <Card>
      <CardBody>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-1 text-3xl font-bold text-gray-900 tabular-nums">
              {typeof value === 'number' ? value.toLocaleString() : value}
            </p>
            {sub && <p className="mt-0.5 text-xs text-gray-400">{sub}</p>}
            {trend && (
              <p className={`mt-1 text-xs font-medium ${trend.value >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}% {trend.label}
              </p>
            )}
          </div>
          {icon && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              {icon}
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
