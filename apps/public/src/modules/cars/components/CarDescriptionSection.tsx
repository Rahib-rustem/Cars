'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/design-system';
import { RichTextViewer } from '@cars/ui/rich-text-editor';
import { useI18n } from '@/shared/contexts/I18nContext';

interface CarDescriptionSectionProps {
  html: string;
}

/** Collapsed height target (~6 lines). Content taller than this by more than
 * COLLAPSE_TOLERANCE_PX gets a "read more" affordance — anything closer just
 * renders in full, so we never collapse text that barely needed it. Measured
 * against the real rendered height (scrollHeight), not a character-count
 * guess, since bullet-heavy descriptions wrap very differently than prose. */
const COLLAPSED_HEIGHT_PX = 152;
const COLLAPSE_TOLERANCE_PX = 32;
const FADE_HEIGHT_PX = 32;

export function CarDescriptionSection({ html }: CarDescriptionSectionProps) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const [shouldCollapse, setShouldCollapse] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    setShouldCollapse(el.scrollHeight > COLLAPSED_HEIGHT_PX + COLLAPSE_TOLERANCE_PX);
  }, [html]);

  const collapsed = shouldCollapse && !expanded;

  return (
    <section
      className="rounded-xl border border-gray-100 bg-white p-6 shadow-card"
      aria-labelledby="car-description-heading"
    >
      <h2 id="car-description-heading" className="mb-3 text-base font-bold text-gray-900">
        {t('car.description')}
      </h2>

      <div className="relative">
        <div
          ref={contentRef}
          className={collapsed ? 'overflow-hidden' : undefined}
          style={collapsed ? { maxHeight: COLLAPSED_HEIGHT_PX } : undefined}
        >
          <RichTextViewer html={html} />
        </div>

        {collapsed ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-white to-transparent"
            style={{ height: FADE_HEIGHT_PX }}
          />
        ) : null}
      </div>

      {shouldCollapse ? (
        <Button
          type="button"
          variant="ghost"
          // text-primary-700 not -600: #ea580c on white is 3.56:1, under WCAG AA's 4.5:1
          // for normal text — Lighthouse's color-contrast audit flags it. -700 is 5.18:1.
          className="relative mt-2 px-0 text-primary-700 before:absolute before:-inset-0.5 before:content-[''] hover:bg-transparent hover:text-primary-800"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? t('car.description.showLess') : t('car.description.showMore')}
        </Button>
      ) : null}
    </section>
  );
}
