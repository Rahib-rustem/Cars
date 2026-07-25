'use client';

import { useI18n } from '@/shared/contexts/I18nContext';

/** First focusable control — jumps keyboard users past chrome into main content. */
export function SkipToContent() {
  const { t } = useI18n();

  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-700 focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
    >
      {t('nav.skipToContent')}
    </a>
  );
}
