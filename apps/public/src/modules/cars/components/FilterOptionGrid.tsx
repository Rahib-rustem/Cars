'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, ChipGridSkeleton, Input, cn } from '@/design-system';
import { CarIcon, ChevronDownIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { vehicleCatalogApi } from '@/modules/dashboard/services/vehicleCatalogApi';
import { POPULAR_CITIES } from './carFilterUtils';

interface GridItem {
  id: string;
  name: string;
  logoUrl?: string | null;
}

const SEARCH_THRESHOLD = 8;

/** Same card shape as create-listing's MakePicker/ModelPickerPanel — reused
 * here verbatim (not reinvented) so the filter panel matches the exact
 * card grid the user already sees when placing a listing. */
function OptionCard({
  item,
  active,
  showLogo,
  onSelect,
}: {
  item: GridItem;
  active: boolean;
  showLogo: boolean;
  onSelect: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onSelect}
      className={cn(
        'h-auto min-h-[72px] flex-col items-center justify-center gap-1 rounded-xl border-2 px-2 py-2.5 text-center font-normal shadow-none',
        active
          ? 'border-primary-500 bg-primary-50 hover:bg-primary-50'
          : 'border-gray-100 hover:border-primary-200 hover:bg-primary-50/40',
      )}
    >
      {showLogo ? (
        item.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.logoUrl} alt="" className="h-7 w-7 shrink-0 rounded object-contain" />
        ) : (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-gray-100 text-gray-400">
            <CarIcon size={14} />
          </span>
        )
      ) : null}
      {/* Smaller + tighter line height than the create-listing card, and
          two lines instead of truncating to one — a name like "Land Rover"
          or "Grand Cherokee" was clipping to "Land…"/"Grand…" otherwise. */}
      <span className="line-clamp-2 w-full min-w-0 text-xs font-medium leading-tight text-gray-900">
        {item.name}
      </span>
    </Button>
  );
}

function OptionGrid({ items, showLogo, selectedId, onSelect }: {
  items: GridItem[];
  showLogo: boolean;
  selectedId: string | null;
  onSelect: (item: GridItem) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {items.map((item) => (
        <OptionCard
          key={item.id}
          item={item}
          active={item.id === selectedId}
          showLogo={showLogo}
          onSelect={() => onSelect(item)}
        />
      ))}
    </div>
  );
}

interface FilterOptionGridProps {
  mode: 'make' | 'model' | 'city';
  label: string;
  /** Selected value's name — '' means nothing picked. */
  value: string;
  onChange: (name: string) => void;
  /** Required for mode="model" — which make's models to browse. */
  makeId?: string;
  expanded: boolean;
  onExpandedChanged: (value: boolean) => void;
  disabled?: boolean;
}

/** Closed-field/tap-to-open icon-card grid — the web mirror of Flutter's
 * `ListingOptionGrid(startCollapsed: true)`. Stays a closed pill until
 * tapped (unlike `FilterSuggestInput`, which opens as soon as you focus
 * the text field), then opens as a bordered inline panel — never a
 * floating/absolute dropdown, so it can't visually overlap whatever sits
 * below it in the sheet. */
export function FilterOptionGrid({
  mode,
  label,
  value,
  onChange,
  makeId,
  expanded,
  onExpandedChanged,
  disabled = false,
}: FilterOptionGridProps) {
  const { t } = useI18n();
  const loadCities = useLoadCities();
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [popular, setPopular] = useState<GridItem[]>([]);
  const [other, setOther] = useState<GridItem[]>([]);
  const [results, setResults] = useState<GridItem[]>([]);
  const [showOther, setShowOther] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const popularCacheRef = useRef<{ popular: GridItem[]; other: GridItem[] } | null>(null);

  const showLogo = mode === 'make';
  const isSearching = query.trim().length > 0;

  // Resolves the selected id from the name we're handed (URL prefill, or a
  // pick made while `other`/`results` held it) — grid cards select by id.
  useEffect(() => {
    const trimmed = value.trim();
    if (!trimmed) {
      setSelectedId(null);
      return;
    }
    const found = [...popular, ...other, ...results].find(
      (item) => item.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (found) setSelectedId(found.id);
  }, [value, popular, other, results]);

  const loadBase = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === 'make') {
        if (!popularCacheRef.current) {
          const res = await vehicleCatalogApi.groupedMakes();
          popularCacheRef.current = {
            popular: (res.data?.popular ?? []).map((m) => ({ id: m.id, name: m.name, logoUrl: m.logoUrl })),
            other: (res.data?.other ?? []).map((m) => ({ id: m.id, name: m.name, logoUrl: m.logoUrl })),
          };
        }
        setPopular(popularCacheRef.current.popular);
        setOther(popularCacheRef.current.other);
      } else if (mode === 'model') {
        if (!makeId) {
          setPopular([]);
          return;
        }
        // Picker variant, not the plain models list — carries `suggested`,
        // same flag create-listing's ModelPickerPanel uses to show the
        // most common models in the Azerbaijan market first.
        const res = await vehicleCatalogApi.pickerModelsForMake(makeId, '');
        const models = res.data ?? [];
        const suggested = models.filter((m) => m.suggested);
        const visible = suggested.length > 0 ? suggested : models.slice(0, 20);
        const visibleIds = new Set(visible.map((m) => m.id));
        setPopular(visible.map((m) => ({ id: m.id, name: m.name })));
        setOther(models.filter((m) => !visibleIds.has(m.id)).map((m) => ({ id: m.id, name: m.name })));
      } else {
        const res = await loadCities('');
        const byName = new Map(res.map((c) => [c.name, c]));
        setPopular(
          POPULAR_CITIES.filter((name) => byName.has(name)).map((name) => ({
            id: name,
            name,
          })),
        );
        setOther([]);
      }
    } catch {
      setPopular([]);
      setOther([]);
    } finally {
      setLoading(false);
    }
  }, [mode, makeId, loadCities]);

  useEffect(() => {
    setQuery('');
    setShowOther(false);
    setResults([]);
    void loadBase();
    // Model's base list depends on which make we're browsing — re-fetch
    // whenever it changes, same as clearing/reloading on mode changes.
  }, [loadBase]);

  const search = useCallback(
    async (q: string) => {
      setLoading(true);
      try {
        if (mode === 'make') {
          const res = await vehicleCatalogApi.searchMakes(q, 200);
          setResults((res.data ?? []).map((m) => ({ id: m.id, name: m.name, logoUrl: m.logoUrl })));
        } else if (mode === 'model') {
          if (!makeId) {
            setResults([]);
            return;
          }
          const res = await vehicleCatalogApi.pickerModelsForMake(makeId, q);
          setResults((res.data ?? []).map((m) => ({ id: m.id, name: m.name })));
        } else {
          const res = await loadCities(q);
          setResults(res.map((c) => ({ id: c.name, name: c.name })));
        }
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [mode, makeId, loadCities],
  );

  useEffect(() => {
    if (!expanded) return;
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => void search(query), 220);
    return () => clearTimeout(timer);
  }, [query, expanded, search]);

  function pick(item: GridItem) {
    setSelectedId(item.id);
    onChange(item.name);
    onExpandedChanged(false);
  }

  function clear() {
    setSelectedId(null);
    onChange('');
  }

  const visible = isSearching ? results : popular;
  const totalKnown = isSearching ? results.length : popular.length + other.length;

  if (!expanded) {
    if (selectedId && value.trim()) {
      return (
        <Button
          type="button"
          variant="ghost"
          size="auto"
          onClick={clear}
          aria-label={t('action.reset')}
          className={cn(
            'w-full items-center justify-between gap-2.5 overflow-hidden rounded-xl border border-primary-300',
            'bg-primary-50 px-3 py-2 text-left font-normal shadow-none',
            'hover:border-primary-400 hover:bg-primary-100/80',
          )}
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-medium leading-tight text-primary-600/80">{label}</span>
            <span className="block truncate text-sm font-semibold leading-snug text-primary-900">{value}</span>
          </span>
          <span
            aria-hidden
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-500 text-xs font-bold leading-none text-white"
          >
            ×
          </span>
        </Button>
      );
    }
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => onExpandedChanged(true)}
        className={cn(
          'flex h-11 w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-400',
          disabled ? 'cursor-not-allowed opacity-60' : 'hover:border-primary-200',
        )}
      >
        <span>{label}</span>
        <ChevronDownIcon size={16} className="text-gray-400" />
      </button>
    );
  }

  return (
    <div className="w-full rounded-xl border border-gray-200 bg-gray-50/80 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-900">{label}</h3>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('action.close')}
          onClick={() => onExpandedChanged(false)}
          className="h-7 w-7 shadow-none hover:bg-transparent"
        >
          ×
        </Button>
      </div>

      {totalKnown > SEARCH_THRESHOLD && (
        <Input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            mode === 'make'
              ? t('listing.make.search')
              : mode === 'model'
                ? t('listing.model.search')
                : t('action.search')
          }
          className="mb-2 h-11 rounded-xl"
        />
      )}

      {loading && visible.length === 0 ? (
        <ChipGridSkeleton count={8} className="grid-cols-4" />
      ) : visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">{t('common.noResults')}</p>
      ) : (
        <div className="max-h-[min(420px,55vh)] space-y-3 overflow-y-auto pr-1">
          <OptionGrid items={visible} showLogo={showLogo} selectedId={selectedId} onSelect={pick} />
          {!isSearching && other.length > 0 && (
            showOther ? (
              <OptionGrid items={other} showLogo={showLogo} selectedId={selectedId} onSelect={pick} />
            ) : (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => setShowOther(true)}
                  className="h-auto px-0"
                >
                  {mode === 'model' ? t('listing.model.allModels') : t('listing.filters.allMakes')}
                </Button>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
