'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Button, cn, Input } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { vehicleCatalogApi } from '@/modules/dashboard/services/vehicleCatalogApi';

interface SuggestItem {
  id: string;
  name: string;
}

interface FilterSuggestInputProps {
  label: string;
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
  label,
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
  const [items, setItems] = useState<SuggestItem[]>([]);
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(
    async (q: string) => {
      if (mode === 'model' && !makeId) {
        setItems([]);
        return;
      }
      setLoading(true);
      try {
        if (mode === 'make') {
          const res = await vehicleCatalogApi.searchMakes(q, 12);
          setItems((res.data ?? []).map((m) => ({ id: m.id, name: m.name })));
        } else if (makeId) {
          const res = await vehicleCatalogApi.modelsForMake(makeId, q, 20);
          setItems((res.data ?? []).map((m) => ({ id: m.id, name: m.name })));
        }
      } catch {
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [makeId, mode],
  );

  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => load(value), 220);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value, open, load]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  function pick(name: string) {
    onChange(name);
    setOpen(false);
  }

  return (
    <div ref={wrapRef} className={cn('relative', className)}>
      <Input
        label={label}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        disabled={disabled}
        placeholder={placeholder}
        value={value}
        autoComplete="off"
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setHighlight(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!open || items.length === 0) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlight((h) => Math.min(h + 1, items.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === 'Enter' && items[highlight]) {
            e.preventDefault();
            pick(items[highlight].name);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        className="h-10 border-gray-300"
      />
      {open && !disabled && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-50 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg"
        >
          {loading && (
            <li className="px-3 py-2 text-xs text-gray-400">{t('listing.filters.suggestLoading')}</li>
          )}
          {!loading && items.length === 0 && (
            <li className="px-3 py-2 text-xs text-gray-400">{t('listing.filters.suggestEmpty')}</li>
          )}
          {!loading &&
            items.map((item, i) => (
              <li key={item.id} role="option" aria-selected={i === highlight}>
                <Button
                  type="button"
                  variant="ghost"
                  className={cn(
                    'h-auto w-full justify-start rounded-none px-3 py-2 text-left text-sm shadow-none',
                    i === highlight ? 'bg-primary-50 text-primary-800' : 'text-gray-800 hover:bg-gray-50',
                  )}
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => pick(item.name)}
                >
                  {item.name}
                </Button>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
