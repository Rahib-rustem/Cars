'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getInfoPageContent } from '@cars/shared/info';
import type { InfoPageContent, InfoPageId } from '@cars/shared/info';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api';

interface ContentPageApiResponse {
  content: InfoPageContent;
}

/**
 * Live CMS content: static fallback, then API (no-store), refetch on focus + interval.
 */
export function useInfoPageContent(pageId: InfoPageId): InfoPageContent {
  const { locale } = useI18n();
  const staticContent = useMemo(() => getInfoPageContent(locale, pageId), [locale, pageId]);
  const [content, setContent] = useState(staticContent);

  const fetchLive = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/content/${pageId}?locale=${locale}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as ContentPageApiResponse;
      if (data?.content) setContent(data.content);
    } catch {
      // keep static fallback
    }
  }, [pageId, locale]);

  useEffect(() => {
    setContent(staticContent);
    fetchLive();
    const interval = setInterval(fetchLive, 60_000);
    const onFocus = () => fetchLive();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [staticContent, fetchLive]);

  return content;
}
