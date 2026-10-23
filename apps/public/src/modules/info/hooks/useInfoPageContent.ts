'use client';

import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getInfoPageContent, sanitizePublicInfoContent } from '@cars/shared/info';
import type { InfoPageContent, InfoPageId } from '@cars/shared/info';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api';

interface ContentPageApiResponse {
  content: InfoPageContent;
}

/** A focus re-check at most this often — CMS edits are rare and the SSR page is revalidated on demand. */
const FOCUS_RECHECK_MS = 5 * 60_000;

/**
 * CMS content: the server-rendered copy (kept fresh by on-demand revalidation), re-checked when
 * the visitor comes back to the tab after a while. Before (2026-10-23 audit): an immediate
 * client refetch of what SSR had just rendered, then one every minute and on every focus.
 */
export function useInfoPageContent(
  pageId: InfoPageId,
  initialContent?: InfoPageContent,
): InfoPageContent {
  const { locale } = useI18n();
  const fallback = sanitizePublicInfoContent(initialContent ?? getInfoPageContent(locale, pageId));
  const [content, setContent] = useState(fallback);

  const fetchLive = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/content/${pageId}?locale=${locale}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as ContentPageApiResponse;
      if (data?.content) setContent(sanitizePublicInfoContent(data.content));
    } catch {
      // keep current content
    }
  }, [pageId, locale]);

  useEffect(() => {
    setContent(sanitizePublicInfoContent(initialContent ?? getInfoPageContent(locale, pageId)));
    let checkedAt = Date.now();
    if (!initialContent) void fetchLive(); // only the static fallback was available — ask once
    const onFocus = () => {
      if (Date.now() - checkedAt < FOCUS_RECHECK_MS) return;
      checkedAt = Date.now();
      void fetchLive();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [initialContent, locale, pageId, fetchLive]);

  return content;
}
