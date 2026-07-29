'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Button, cn, FloatingLabelInput } from '@/design-system';
import { useDismissOnOutside } from '@cars/ui/hooks/useDismissOnOutside';
import { ChevronDownIcon, XIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { vehicleCatalogApi } from '@/modules/dashboard/services/vehicleCatalogApi';

interface SuggestItem {
  id: string;
  name: string;
  logoUrl?: string | null;
}

interface SuggestSection {
  key: string;
  title: string;
  items: SuggestItem[];
}

interface FilterSuggestInputProps {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  /** When set, suggestions come from models for this make id */
  makeId?: string;
  mode: 'make' | 'model';
  disabled?: boolean;
  className?: string;
}

export function FilterSuggestInput({
  placeholder,
  value,
  onChange,
  makeId,
  mode,
  disabled,
  className,
}: FilterSuggestInputProps) {
  const { t } = useI18n();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sections, setSections] = useState<SuggestSection[]>([]);
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const groupedCacheRef = useRef<{ popular: SuggestItem[]; other: SuggestItem[] } | null>(null);
  const [selectedLogoUrl, setSelectedLogoUrl] = useState<string | null>(null);
  const resolvedForRef = useRef('');

  const flatItems = sections.flatMap((s) => s.items);

  const load = useCallback(
    async (q: string) => {
      if (mode === 'model' && !makeId) {
        setSections([]);
        return;
      }
      setLoading(true);
      try {
        if (mode === 'make') {
          const query = q.trim();
          if (query) {
            const res = await vehicleCatalogApi.searchMakes(query, 200);
            const items = (res.data ?? []).map((m) => ({ id: m.id, name: m.name, logoUrl: m.logoUrl }));
            setSections(items.length ? [{ key: 'search', title: '', items }] : []);
          } else {
            if (!groupedCacheRef.current) {
              const res = await vehicleCatalogApi.groupedMakes();
              groupedCacheRef.current = {
                popular: (res.data?.popular ?? []).map((m) => ({ id: m.id, name: m.name, logoUrl: m.logoUrl })),
                other: (res.data?.other ?? []).map((m) => ({ id: m.id, name: m.name, logoUrl: m.logoUrl })),
              };
            }
            const { popular, other } = groupedCacheRef.current;
            const next: SuggestSection[] = [];
            if (popular.length) {
              next.push({
                key: 'popular',
                title: t('listing.filters.popularMakes'),
                items: popular,
              });
            }
            if (other.length) {
              next.push({
                key: 'other',
                title: t('listing.filters.allMakes'),
                items: other,
              });
            }
            setSections(next);
          }
        } else if (makeId) {
          const res = await vehicleCatalogApi.modelsForMake(makeId, q, 200);
          const items = (res.data ?? []).map((m) => ({ id: m.id, name: m.name }));
          setSections(items.length ? [{ key: 'models', title: '', items }] : []);
        }
      } catch {
        setSections([]);
      } finally {
        setLoading(false);
      }
    },
    [makeId, mode, t],
  );

  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(value), mode === 'make' && !value.trim() ? 0 : 220);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value, open, load, mode]);

  useDismissOnOutside(open, wrapRef, () => setOpen(false));

  function pick(item: SuggestItem) {
    onChange(item.name);
    setOpen(false);
    if (mode === 'make') {
      resolvedForRef.current = item.name;
      setSelectedLogoUrl(item.logoUrl ?? null);
    }
  }

  function clear() {
    onChange('');
    setOpen(false);
    resolvedForRef.current = '';
    setSelectedLogoUrl(null);
    inputRef.current?.focus();
  }

  // Resolves the make icon for a value that arrived from outside a pick (URL prefill, back
  // button, etc). Skipped while the dropdown is open so it never fires on every keystroke.
  useEffect(() => {
    if (mode !== 'make') return;
    const trimmed = value.trim();
    if (!trimmed) {
      resolvedForRef.current = '';
      setSelectedLogoUrl(null);
      return;
    }
    if (open || resolvedForRef.current === trimmed) return;
    let cancelled = false;
    vehicleCatalogApi.searchMakes(trimmed, 1).then((res) => {
      if (cancelled) return;
      const match = (res.data ?? []).find((m) => m.name.toLowerCase() === trimmed.toLowerCase());
      resolvedForRef.current = trimmed;
      setSelectedLogoUrl(match?.logoUrl ?? null);
    }).catch(() => {
      if (!cancelled) {
        resolvedForRef.current = trimmed;
        setSelectedLogoUrl(null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [mode, value, open]);

  return (
    <div ref={wrapRef} className={cn('relative', className)}>
      <FloatingLabelInput
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        disabled={disabled}
        label={placeholder}
        value={value}
        floatActive={open}
        autoComplete="off"
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setHighlight(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!open || flatItems.length === 0) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlight((h) => Math.min(h + 1, flatItems.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === 'Enter' && flatItems[highlight]) {
            e.preventDefault();
            pick(flatItems[highlight]);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        className="h-10 border-gray-200"
        leftIcon={
          mode === 'make' && selectedLogoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={selectedLogoUrl} alt="" className="h-4 w-4 rounded-full object-contain" />
          ) : undefined
        }
        rightIcon={
          <div className="flex items-center">
            {!disabled && value.trim() && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                tabIndex={-1}
                aria-label={t('action.reset')}
                onMouseDown={(e) => e.preventDefault()}
                onClick={clear}
                className="h-7 w-7 shadow-none hover:bg-transparent"
              >
                <XIcon size={14} className="text-gray-400" />
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              tabIndex={-1}
              disabled={disabled}
              aria-label={placeholder}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (disabled) return;
                setOpen((v) => {
                  const next = !v;
                  if (next) inputRef.current?.focus();
                  return next;
                });
              }}
              className="h-7 w-7 shadow-none hover:bg-transparent"
            >
              <ChevronDownIcon
                size={16}
                className={cn('text-gray-400 transition-transform duration-200', open && 'rotate-180')}
              />
            </Button>
          </div>
        }
      />
      {open && !disabled && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-50 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg"
        >
          {loading && (
            <li className="px-3 py-2 text-xs text-gray-400">{t('listing.filters.suggestLoading')}</li>
          )}
          {!loading && flatItems.length === 0 && (
            <li className="px-3 py-2 text-xs text-gray-400">{t('listing.filters.suggestEmpty')}</li>
          )}
          {!loading &&
            sections.map((section) => {
              let offset = 0;
              for (const s of sections) {
                if (s.key === section.key) break;
                offset += s.items.length;
              }
              return (
                <li key={section.key} role="presentation">
                  {section.title ? (
                    <p className="sticky top-0 z-[1] bg-gray-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-gray-500">
                      {section.title}
                    </p>
                  ) : null}
                  <ul role="group">
                    {section.items.map((item, i) => {
                      const index = offset + i;
                      return (
                        <li key={item.id} role="option" aria-selected={index === highlight}>
                          <Button
                            type="button"
                            variant="ghost"
                            className={cn(
                              'h-auto w-full justify-start gap-2 rounded-none px-3 py-2 text-left text-sm shadow-none',
                              index === highlight
                                ? 'bg-primary-50 text-primary-800'
                                : 'text-gray-800 hover:bg-gray-50',
                            )}
                            onMouseEnter={() => setHighlight(index)}
                            onClick={() => pick(item)}
                          >
                            {mode === 'make' && item.logoUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.logoUrl}
                                alt=""
                                className="h-4 w-4 shrink-0 rounded-full object-contain"
                              />
                            ) : null}
                            <span className="truncate">{item.name}</span>
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
        </ul>
      )}
    </div>
  );
}
