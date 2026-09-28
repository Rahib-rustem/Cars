'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../cn';
import { XIcon } from '../icons';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  overlayClassName?: string;
  /** Pinned below the scrollable body — stays visible while content overflows. */
  footer?: ReactNode;
  footerClassName?: string;
  /** Accessible label when title is omitted */
  ariaLabel?: string;
  /** Rendered in the fixed header, between the title and the close button —
   * e.g. a de-emphasized "Reset" text link that shouldn't compete with the
   * footer's primary action. */
  headerAction?: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  className,
  bodyClassName,
  overlayClassName,
  footer,
  footerClassName,
  ariaLabel,
  headerAction,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4',
        overlayClassName,
      )}
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : ariaLabel}
        onMouseDown={(e) => e.stopPropagation()}
        className={cn(
          'flex max-h-[calc(100dvh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-xl',
          className,
        )}
      >
        {(title != null || ariaLabel) && (
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
            {title != null && (
              <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
            )}
            <div className="ml-auto flex shrink-0 items-center gap-3">
              {headerAction}
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Close"
              >
                <XIcon size={18} />
              </button>
            </div>
          </div>
        )}
        <div className={cn('min-h-0 flex-1 overflow-y-auto px-5 py-4', bodyClassName)}>{children}</div>
        {footer != null ? (
          <div className={cn('shrink-0 border-t border-gray-200 bg-white px-5 py-4', footerClassName)}>
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
