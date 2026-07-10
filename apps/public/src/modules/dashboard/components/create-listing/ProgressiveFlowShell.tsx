'use client';

import { type ReactNode } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { cn } from '@/design-system';
import { CheckIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

export interface CompletedFlowItem {
  id: string;
  label: string;
  value: string;
  onEdit: () => void;
}

interface Props {
  completedItems: CompletedFlowItem[];
  activeKey: string;
  activeLabel: string;
  stepNumber: number;
  totalSteps: number;
  children: ReactNode;
  completeMessage?: string;
  error?: string;
  celebrating?: boolean;
  celebratingValue?: string;
  lastConfirmedId?: string | null;
}

export function ProgressiveFlowShell({
  completedItems,
  activeKey,
  activeLabel,
  stepNumber,
  totalSteps,
  children,
  completeMessage,
  error,
  celebrating = false,
  celebratingValue,
  lastConfirmedId,
}: Props) {
  const { t } = useI18n();
  const progress = Math.round((stepNumber / totalSteps) * 100);

  return (
    <div className="flex min-h-[460px] flex-col">
      <LayoutGroup>
        {/* Progress bar */}
        <div className="mb-4 shrink-0">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-gray-600">
              {t('listing.progress.step', { current: String(stepNumber), total: String(totalSteps) })}
            </span>
            <span className="font-semibold text-primary-600">{progress}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-primary-500 to-primary-600"
              initial={false}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
            />
          </div>
        </div>

        {completedItems.length > 0 && (
          <motion.div
            layout
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mb-4 shrink-0 overflow-hidden"
          >
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
              {t('listing.progress.selected')}
            </p>
            <div className="flex max-h-[92px] flex-wrap gap-2 overflow-y-auto pr-1">
              <AnimatePresence initial={false}>
                {completedItems.map((item) => {
                  const isNew = item.id === lastConfirmedId;
                  return (
                    <motion.button
                      key={item.id}
                      layout
                      type="button"
                      initial={{ opacity: 0, scale: 0.6, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 26,
                        delay: isNew ? 0.05 : 0,
                      }}
                      onClick={item.onEdit}
                      className={cn(
                        'group relative inline-flex max-w-full items-center gap-2 rounded-full border-2 px-3.5 py-2 text-left',
                        'border-primary-200 bg-gradient-to-r from-primary-50 to-white shadow-sm',
                        'transition-all hover:border-primary-400 hover:shadow-glow',
                        isNew && 'ring-2 ring-primary-400/60 ring-offset-1',
                      )}
                    >
                      {isNew && (
                        <motion.span
                          layoutId={`chip-glow-${item.id}`}
                          className="pointer-events-none absolute inset-0 rounded-full bg-primary-400/20"
                          initial={{ opacity: 0.8, scale: 1 }}
                          animate={{ opacity: 0, scale: 1.4 }}
                          transition={{ duration: 0.7 }}
                        />
                      )}
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-600 text-white">
                        <CheckIcon size={11} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[10px] font-semibold uppercase tracking-wide text-primary-700/80">
                          {item.label}
                        </span>
                        <span className="block truncate text-sm font-bold text-gray-900">{item.value}</span>
                      </span>
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {completeMessage ? (
            <motion.div
              key="done"
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
              className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-primary-200 bg-gradient-to-b from-primary-50 to-white px-6 py-14 text-center shadow-glow"
            >
              <motion.span
                initial={{ scale: 0, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.08, type: 'spring', stiffness: 280, damping: 18 }}
                className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-lg"
              >
                <CheckIcon size={26} />
              </motion.span>
              <p className="text-base font-semibold text-gray-900">{completeMessage}</p>
            </motion.div>
          ) : (
            <motion.div
              key={activeKey}
              layout
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.32, ease: [0.4, 0, 0.2, 1] }}
              className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border-2 border-gray-200 bg-white shadow-lg"
            >
              {/* Header */}
              <div className="relative shrink-0 overflow-hidden bg-gradient-to-r from-primary-600 via-primary-500 to-primary-600 px-5 py-4">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.15),transparent_50%)]" />
                <div className="relative flex items-center gap-3">
                  <motion.span
                    key={stepNumber}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 20 }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20 text-sm font-bold text-white ring-1 ring-white/30 backdrop-blur-sm"
                  >
                    {stepNumber}
                  </motion.span>
                  <h3 className="text-lg font-bold tracking-tight text-white">{activeLabel}</h3>
                </div>
              </div>

              {/* Content */}
              <div className="relative min-h-[300px] flex-1 overflow-y-auto bg-gray-50/50 p-5 sm:min-h-[340px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeKey}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.26 }}
                  >
                    {children}
                    {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}
                  </motion.div>
                </AnimatePresence>

                {/* Selection celebration overlay */}
                <AnimatePresence>
                  {celebrating && (
                    <motion.div
                      key="celebrate"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/75 backdrop-blur-[2px]"
                    >
                      <motion.div
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 1.15, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                        className="flex flex-col items-center gap-3 rounded-2xl border-2 border-primary-300 bg-white px-8 py-6 shadow-glow"
                      >
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: [0, 1.2, 1] }}
                          transition={{ duration: 0.4, times: [0, 0.6, 1] }}
                          className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-lg"
                        >
                          <CheckIcon size={28} />
                        </motion.span>
                        {celebratingValue && (
                          <motion.p
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.12 }}
                            className="max-w-[220px] truncate text-center text-sm font-bold text-gray-900"
                          >
                            {celebratingValue}
                          </motion.p>
                        )}
                        <motion.p
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.2 }}
                          className="text-xs font-semibold uppercase tracking-wider text-primary-600"
                        >
                          {t('listing.progress.saved')}
                        </motion.p>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </LayoutGroup>
    </div>
  );
}
