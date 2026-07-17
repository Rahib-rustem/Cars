'use client';

import * as React from 'react';
import { cn } from '../../cn';
import { sanitizeHtml, isEmptyHtml, hasEscapedHtmlTags } from './sanitize';
import { RICH_TEXT_PROSE_CLASS } from './proseStyles';

export interface RichTextViewerProps {
  html: string;
  className?: string;
  /** Treat plain text (no tags) as pre-wrapped paragraphs for legacy content */
  asPlainFallback?: boolean;
}

function looksLikeHtml(value: string): boolean {
  return /<\/?[a-z][\s\S]*>/i.test(value) || hasEscapedHtmlTags(value);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function RichTextViewer({
  html,
  className,
  asPlainFallback = true,
}: RichTextViewerProps) {
  const content = React.useMemo(() => {
    if (!html || isEmptyHtml(html)) return '';
    // Never plain-escape content that is (or contains) markup / escaped markup
    if (asPlainFallback && !looksLikeHtml(html)) {
      return sanitizeHtml(
        escapeHtml(html)
          .split(/\n{2,}/)
          .map((para) => `<p>${para.replace(/\n/g, '<br>')}</p>`)
          .join(''),
      );
    }
    return sanitizeHtml(html);
  }, [html, asPlainFallback]);

  if (!content) return null;

  return (
    <div
      className={cn(RICH_TEXT_PROSE_CLASS, className)}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
}
