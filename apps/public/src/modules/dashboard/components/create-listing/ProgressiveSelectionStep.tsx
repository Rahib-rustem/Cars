'use client';

import { type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/design-system';
import { CheckIcon, ChevronDownIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

interface Props {
  label: string;
  value?: string;
  completed: boolean;
  active: boolean;
  onEdit?: () => void;
  children?: ReactNode;
  error?: string;
  index?: number;
}

export function ProgressiveSelectionStep({
  label,
  value,
  completed,
  active,
  onEdit,
  children,
  error,
  index = 0,
}: Props) {
  const { t } = useI18n();
  const showSummary = completed && !active;

  if (!completed && !active) return null;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04, ease: [0.4, 0, 0.2, 1] }}
      className="overflow-hidden"
    >
      {showSummary ? (
        <motion.button
          type="button"
          layout
          onClick={onEdit}
          className={cn(
            'group flex w-full items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/80 px-4 py-3 text-left',
            'transition-colors hover:border-primary-200 hover:bg-primary-50/40',
          )}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-600 text-white">
            <CheckIcon size={14} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-gray-500">{label}</span>
            <span className="block truncate text-sm font-semibold text-gray-900">{value}</span>
          </span>
          <span className="shrink-0 text-xs font-medium text-primary-600 opacity-0 transition-opacity group-hover:opacity-100">
            {t('action.edit')}
          </span>
        </motion.button>
      ) : (
        <div className="rounded-xl border border-primary-100 bg-white p-1 shadow-sm ring-1 ring-primary-100/60">
          <div className="flex items-center gap-2 px-3 py-2">
            <motion.span
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700"
            >
              {index + 1}
            </motion.span>
            <span className="text-sm font-semibold text-gray-900">{label}</span>
            <ChevronDownIcon size={14} className="ml-auto shrink-0 rotate-180 text-primary-400" />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key="content"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              className="overflow-hidden px-3 pb-3 pt-1"
            >
              {children}
              {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}
