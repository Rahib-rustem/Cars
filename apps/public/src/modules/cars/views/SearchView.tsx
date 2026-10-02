'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { SearchIcon, XIcon } from '@cars/ui/icons';
import type { SearchSuggestion } from '@cars/types';
import { Button, EmptyState } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { useTypewriterPlaceholder } from '@/shared/hooks/useTypewriterPlaceholder';
import { searchApi } from '../services/searchApi';

const DEBOUNCE_MS = 250;

/**
 * Smart search: typo-tolerant make/model matching (Postgres pg_trgm, backend-side — see
 * SearchService), no external AI call. The animated placeholder below is pure UI (typewriter
 * effect cycling through real example queries) so a first-time visitor sees how to search
 * without reading instructions — it carries zero of the actual matching logic.
 */
export function SearchView() {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const examples = [
    t('search.example.1'),
    t('search.example.2'),
    t('search.example.3'),
    t('search.example.4'),
  ];
  const animatedPlaceholder = useTypewriterPlaceholder(examples);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearched(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await searchApi.suggest(trimmed);
        setResults(res.data ?? []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
        setSearched(true);
      }
    }, DEBOUNCE_MS);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
      <h1 className="mb-4 text-xl font-bold text-gray-900">{t('search.title')}</h1>

      <div className="relative">
        <SearchIcon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={query ? undefined : `${t('search.placeholderPrefix')} ${animatedPlaceholder}`}
          autoComplete="off"
          className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-10 text-base text-gray-900 shadow-sm outline-none placeholder:text-gray-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
        />
        {query && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('action.reset')}
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="absolute right-1.5 top-1/2 h-8 w-8 -translate-y-1/2 shadow-none hover:bg-gray-100"
          >
            <XIcon size={16} className="text-gray-400" />
          </Button>
        )}
      </div>

      <div className="mt-4">
        {loading && <p className="px-1 text-sm text-gray-400">{t('search.loading')}</p>}

        {!loading && searched && results.length === 0 && (
          <EmptyState title={t('search.empty')} />
        )}

        {!loading && results.length > 0 && (
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
            {results.map((r) => (
              <li key={r.path}>
                <Link
                  href={localizeHref(locale, r.path)}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-gray-50"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-gray-900">
                    <SearchIcon size={15} className="text-gray-300" />
                    {r.label}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-gray-400">
                    {t('search.resultCount', { count: String(r.count) })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
