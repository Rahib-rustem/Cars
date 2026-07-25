'use client';

import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getInfoPageContent, sanitizePublicInfoContent } from '@cars/shared/info';
import type { InfoPageContent, InfoPageId } from '@cars/shared/info';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api';

interface ContentPageApiResponse {
  content: InfoPageContent;
}

/**
 * Live CMS content: SSR/static initial, then API refresh on focus + interval.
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
    fetchLive();
    const interval = setInterval(fetchLive, 60_000);
    const onFocus = () => fetchLive();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [initialContent, locale, pageId, fetchLive]);

  return content;
}
