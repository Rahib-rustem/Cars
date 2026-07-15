'use client';

import { type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/design-system';
import { XIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

export interface StackedFlowRow {
  id: string;
  label: string;
  value?: string;
  isActive: boolean;
  onClear?: () => void;
  children?: ReactNode;
}

interface Props {
  rows: StackedFlowRow[];
  error?: string;
}

const ROW_TRANSITION = {
  duration: 0.48,
  ease: [0.25, 0.1, 0.25, 1] as const,
};

const LAYOUT_TRANSITION = {
  layout: {
    duration: 0.52,
    ease: [0.25, 0.1, 0.25, 1] as const,
  },
};

export function StackedFlowShell({ rows, error }: Props) {
  const { t } = useI18n();

  return (
    <div className="space-y-2">
      <AnimatePresence initial={false}>
        {rows.map((row) => (
          <motion.div
            key={row.id}
            layout
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ ...ROW_TRANSITION, ...LAYOUT_TRANSITION }}
            className={cn(
              'rounded-xl border bg-white',
              row.isActive ? 'overflow-visible border-primary-300 shadow-sm' : 'overflow-hidden border-gray-200',
            )}
          >
            {row.isActive ? (
              <div className="p-4">
                <p className="mb-3 text-sm font-semibold text-gray-900">{row.label}</p>
                {row.children}
                {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}
              </div>
            ) : (
              <div className="flex items-center gap-3 px-4 py-3">
                <button
                  type="button"
                  onClick={row.onClear}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block text-xs font-medium text-gray-500">{row.label}</span>
                  <span className="block truncate text-sm font-semibold text-gray-900">{row.value || '—'}</span>
                </button>
                {row.onClear && (
                  <button
                    type="button"
                    onClick={row.onClear}
                    aria-label={t('action.edit')}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
                  >
                    <XIcon size={16} />
                  </button>
                )}
              </div>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
