'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/design-system';
import { RichTextViewer, plainTextFromHtml } from '@cars/ui/rich-text-editor';
import { useI18n } from '@/shared/contexts/I18nContext';

interface CarDescriptionSectionProps {
  html: string;
}

const COLLAPSED_TEXT_LIMIT = 340;

export function CarDescriptionSection({ html }: CarDescriptionSectionProps) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);

  const shouldCollapse = useMemo(
    () => plainTextFromHtml(html).length > COLLAPSED_TEXT_LIMIT,
    [html],
  );

  return (
    <section
      className="rounded-xl border border-gray-100 bg-white p-6 shadow-card"
      aria-labelledby="car-description-heading"
    >
      <h2 id="car-description-heading" className="mb-3 font-semibold text-gray-900">
        {t('car.description')}
      </h2>

      <div className="relative">
        <div className={!expanded && shouldCollapse ? 'max-h-40 overflow-hidden' : undefined}>
          <RichTextViewer html={html} />
        </div>

        {!expanded && shouldCollapse ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white via-white/95 to-transparent"
          />
        ) : null}
      </div>

      {shouldCollapse ? (
        <Button
          type="button"
          variant="ghost"
          className="mt-3 px-0 text-primary-600 hover:bg-transparent hover:text-primary-700"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? t('car.description.showLess') : t('car.description.showMore')}
        </Button>
      ) : null}
    </section>
  );
}
