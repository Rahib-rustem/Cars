'use client';

import type { ReactNode } from 'react';
import { cn } from '@/design-system';
import { AccountTabs } from './AccountTabs';

interface Props {
  /** Page title — one clear job for this route. */
  title: string;
  subtitle?: string;
  action?: ReactNode;
  /** Optional classes on the title block (e.g. hide on mobile when chat is open). */
  headerClassName?: string;
  children: ReactNode;
}

/** Shared account chrome: page header + section tabs. Content stays single-purpose. */
export function AccountShell({ title, subtitle, action, headerClassName, children }: Props) {
  return (
    <div className="space-y-6">
      <header
        className={cn(
          'flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between',
          headerClassName,
        )}
      >
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-gray-500">{subtitle}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </header>

      <AccountTabs />

      <div>{children}</div>
    </div>
  );
}
