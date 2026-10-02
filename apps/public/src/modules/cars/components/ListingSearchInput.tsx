'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SearchIcon } from '@cars/ui/icons';
import type { SearchSuggestion } from '@cars/types';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { useTypewriterPlaceholder } from '@/shared/hooks/useTypewriterPlaceholder';
import { searchApi } from '../services/searchApi';

const DEBOUNCE_MS = 250;

/**
 * Free-text search, docked into the filter panel's own row (desktop trial — istifadəçi:
 * "Ətraflı axtarış sol tərəfi boş qalır, oradan search inputu yerləşdirə bilərik" — moved
 * out of the slim header bar, where it felt too cramped, into the row that already has
 * the room). Reuses the same suggest endpoint and typewriter placeholder as /search.
 */
export function ListingSearchInput() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const examples = [
    t('search.example.1'),
    t('search.example.2'),
    t('search.example.3'),
    t('search.example.4'),
  ];
  const animatedPlaceholder = useTypewriterPlaceholder(examples);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await searchApi.suggest(trimmed);
        setResults(res.data ?? []);
      } catch {
        setResults([]);
      }
    }, DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  function goTo(path: string) {
    setOpen(false);
    setQuery('');
    router.push(localizeHref(locale, path));
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <SearchIcon
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
      />
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && results[0]) {
            e.preventDefault();
            goTo(results[0].path);
          }
          if (e.key === 'Escape') setOpen(false);
        }}
        placeholder={query ? undefined : `${t('search.placeholderPrefix')} ${animatedPlaceholder}`}
        aria-label={t('nav.search')}
        autoComplete="off"
        className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-3 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-primary-600 focus:ring-1 focus:ring-primary-600/40"
      />

      {open && results.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-lg">
          {results.slice(0, 6).map((r) => (
            <li key={r.path}>
              <button
                type="button"
                onClick={() => goTo(r.path)}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left hover:bg-gray-50"
              >
                <span className="truncate text-sm font-medium text-gray-900">{r.label}</span>
                <span className="shrink-0 text-xs tabular-nums text-gray-400">
                  {t('search.resultCount', { count: String(r.count) })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
