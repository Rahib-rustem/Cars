'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '../../cn';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { Checkbox } from '../Checkbox';
import { EmptyState } from '../EmptyState';
import { Input } from '../Input';
import { Button } from '../Button';
import { Select } from '../Select';
import { Skeleton } from '../Skeleton';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  EyeIcon,
  SearchIcon,
  SettingsIcon,
  XIcon,
} from '../icons';
import type {
  DataTableColumn,
  DataTableLabels,
  DataTablePagination,
  DataTableProps,
  DataTableSavedView,
  DataTableSort,
} from './types';
import { DEFAULT_TABLE_LABELS as defaultLabels } from './types';

export type { DataTableColumn, DataTableLabels, DataTablePagination, DataTableProps, DataTableSavedView, DataTableSort };
export { DEFAULT_TABLE_LABELS } from './types';

function storageKey(prefix: string, key: string) {
  return `cars:datatable:${prefix}:${key}`;
}

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota exceeded — ignore */
  }
}

function getCellValue<T extends object>(row: T, key: string): unknown {
  return (row as Record<string, unknown>)[key];
}

function getRowKey<T extends object>(
  row: T,
  index: number,
  rowKey?: keyof T | ((row: T, index: number) => string | number),
): string | number {
  if (typeof rowKey === 'function') return rowKey(row, index);
  if (rowKey != null) return row[rowKey] as string | number;
  const record = row as Record<string, unknown>;
  if ('id' in record && record.id != null) return record.id as string | number;
  return index;
}

function cellText(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return '';
}

function mergeLabels(partial?: Partial<DataTableLabels>): DataTableLabels {
  return { ...defaultLabels, ...partial };
}

function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? '');
}

export function DataTable<T extends object>({
  columns,
  data,
  labels: labelsProp,
  loading = false,
  emptyDescription,
  emptyIcon = '🔍',
  storageKey: tableStorageKey,
  searchable = true,
  filterable = true,
  enableSavedViews = true,
  selectable = false,
  selectedKeys: controlledSelectedKeys,
  onSelectionChange,
  selectionStorageKey,
  pagination,
  pageSizeOptions = [10, 20, 30, 50],
  sort: controlledSort,
  onSortChange,
  serverSide = false,
  searchValue,
  onSearchChange,
  toolbarExtra,
  onRowClick,
  actions,
  rowKey,
  className,
}: DataTableProps<T>) {
  const labels = mergeLabels(labelsProp);
  const allColumnKeys = useMemo(() => columns.map((c) => c.key), [columns]);

  const columnsStorageKey = tableStorageKey
    ? storageKey(tableStorageKey, 'columns')
    : null;
  const viewsStorageKey = tableStorageKey ? storageKey(tableStorageKey, 'views') : null;
  const selectionKey = selectionStorageKey
    ? storageKey(selectionStorageKey, 'selection')
    : tableStorageKey
      ? storageKey(tableStorageKey, 'selection')
      : null;

  const [internalSearch, setInternalSearch] = useState('');
  const searchTerm = searchValue !== undefined ? searchValue : internalSearch;
  const setSearchTerm = onSearchChange ?? setInternalSearch;
  const debouncedSearch = useDebouncedValue(searchTerm, 300);

  const [visibleColumns, setVisibleColumns] = useState<string[]>(() => {
    const stored = columnsStorageKey
      ? readStorage<string[] | null>(columnsStorageKey, null)
      : null;
    if (stored?.length) return stored.filter((k) => allColumnKeys.includes(k));
    return allColumnKeys.filter((k) => !columns.find((c) => c.key === k)?.hidden);
  });

  const [savedViews, setSavedViews] = useState<DataTableSavedView[]>(() =>
    viewsStorageKey ? readStorage(viewsStorageKey, []) : [],
  );

  const [internalSort, setInternalSort] = useState<DataTableSort | null>(null);
  const sort = controlledSort !== undefined ? controlledSort : internalSort;

  const [internalSelected, setInternalSelected] = useState<Array<string | number>>(() =>
    selectionKey ? readStorage(selectionKey, []) : [],
  );
  const selectedKeys = controlledSelectedKeys ?? internalSelected;

  const [showColumnsMenu, setShowColumnsMenu] = useState(false);
  const [showViewsMenu, setShowViewsMenu] = useState(false);
  const [viewNameInput, setViewNameInput] = useState('');

  const columnsMenuRef = useRef<HTMLDivElement>(null);
  const viewsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (columnsStorageKey) writeStorage(columnsStorageKey, visibleColumns);
  }, [visibleColumns, columnsStorageKey]);

  useEffect(() => {
    if (viewsStorageKey) writeStorage(viewsStorageKey, savedViews);
  }, [savedViews, viewsStorageKey]);

  useEffect(() => {
    if (selectionKey && controlledSelectedKeys === undefined) {
      writeStorage(selectionKey, internalSelected);
    }
  }, [internalSelected, selectionKey, controlledSelectedKeys]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (columnsMenuRef.current && !columnsMenuRef.current.contains(e.target as Node)) {
        setShowColumnsMenu(false);
      }
      if (viewsMenuRef.current && !viewsMenuRef.current.contains(e.target as Node)) {
        setShowViewsMenu(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const visibleColumnDefs = useMemo(
    () => columns.filter((c) => visibleColumns.includes(c.key)),
    [columns, visibleColumns],
  );

  const filteredData = useMemo(() => {
    if (serverSide || !filterable || !debouncedSearch.trim()) return data;
    const q = debouncedSearch.trim().toLowerCase();
    return data.filter((row) =>
      visibleColumnDefs.some((col) => {
        if (col.render) {
          const rendered = col.render(row, 0);
          return cellText(rendered).toLowerCase().includes(q);
        }
        return cellText(getCellValue(row, col.key)).toLowerCase().includes(q);
      }),
    );
  }, [data, debouncedSearch, filterable, serverSide, visibleColumnDefs]);

  const sortedData = useMemo(() => {
    if (!sort) return filteredData;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortable) return filteredData;
    const dir = sort.direction === 'asc' ? 1 : -1;
    return [...filteredData].sort((a, b) => {
      const av = getCellValue(a, sort.key);
      const bv = getCellValue(b, sort.key);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv), undefined, { numeric: true }) * dir;
    });
  }, [filteredData, sort, columns]);

  const displayData = useMemo(() => {
    if (pagination) return sortedData;
    return sortedData;
  }, [sortedData, pagination]);

  const rowKeysOnPage = useMemo(
    () => displayData.map((row, i) => getRowKey(row, i, rowKey)),
    [displayData, rowKey],
  );

  const allPageSelected =
    rowKeysOnPage.length > 0 && rowKeysOnPage.every((k) => selectedKeys.includes(k));
  const somePageSelected =
    rowKeysOnPage.some((k) => selectedKeys.includes(k)) && !allPageSelected;

  const setSelectedKeys = useCallback(
    (keys: Array<string | number>) => {
      if (onSelectionChange) onSelectionChange(keys);
      else setInternalSelected(keys);
    },
    [onSelectionChange],
  );

  const toggleRow = useCallback(
    (key: string | number) => {
      setSelectedKeys(
        selectedKeys.includes(key)
          ? selectedKeys.filter((k) => k !== key)
          : [...selectedKeys, key],
      );
    },
    [selectedKeys, setSelectedKeys],
  );

  const toggleAllOnPage = useCallback(() => {
    if (allPageSelected) {
      setSelectedKeys(selectedKeys.filter((k) => !rowKeysOnPage.includes(k)));
    } else {
      const merged = new Set([...selectedKeys, ...rowKeysOnPage]);
      setSelectedKeys([...merged]);
    }
  }, [allPageSelected, rowKeysOnPage, selectedKeys, setSelectedKeys]);

  const handleSort = useCallback(
    (key: string) => {
      const col = columns.find((c) => c.key === key);
      if (!col?.sortable) return;
      const next: DataTableSort | null =
        sort?.key === key
          ? sort.direction === 'asc'
            ? { key, direction: 'desc' }
            : null
          : { key, direction: 'asc' };
      if (onSortChange) onSortChange(next);
      else setInternalSort(next);
    },
    [columns, sort, onSortChange],
  );

  const saveCurrentView = useCallback(() => {
    const name = viewNameInput.trim();
    if (!name) return;
    const view: DataTableSavedView = {
      name,
      searchTerm,
      visibleColumns: [...visibleColumns],
      sortKey: sort?.key,
      sortDirection: sort?.direction,
      pageSize: pagination?.pageSize,
    };
    setSavedViews((prev) => {
      const idx = prev.findIndex((v) => v.name === name);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = view;
        return next;
      }
      return [...prev, view];
    });
    setViewNameInput('');
    setShowViewsMenu(false);
  }, [viewNameInput, searchTerm, visibleColumns, sort, pagination?.pageSize]);

  const applyView = useCallback(
    (view: DataTableSavedView) => {
      setSearchTerm(view.searchTerm);
      setVisibleColumns(view.visibleColumns.filter((k) => allColumnKeys.includes(k)));
      const nextSort =
        view.sortKey && view.sortDirection
          ? { key: view.sortKey, direction: view.sortDirection }
          : null;
      if (onSortChange) onSortChange(nextSort);
      else setInternalSort(nextSort);
      if (pagination?.onPageSizeChange && view.pageSize) {
        pagination.onPageSizeChange(view.pageSize);
      }
      pagination?.onPageChange(1);
      setShowViewsMenu(false);
    },
    [allColumnKeys, onSortChange, pagination],
  );

  const deleteView = useCallback((name: string) => {
    setSavedViews((prev) => prev.filter((v) => v.name !== name));
  }, []);

  const resetView = useCallback(() => {
    setSearchTerm('');
    setVisibleColumns(allColumnKeys.filter((k) => !columns.find((c) => c.key === k)?.hidden));
    if (onSortChange) onSortChange(null);
    else setInternalSort(null);
    pagination?.onPageChange(1);
  }, [allColumnKeys, columns, onSortChange, pagination]);

  const totalPages = pagination
    ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize))
    : 1;

  const rangeStart = pagination
    ? pagination.total === 0
      ? 0
      : (pagination.page - 1) * pagination.pageSize + 1
    : displayData.length > 0
      ? 1
      : 0;
  const rangeEnd = pagination
    ? Math.min(pagination.page * pagination.pageSize, pagination.total)
    : displayData.length;

  const skeletonRows = pagination?.pageSize ?? 10;

  return (
    <div className={cn('overflow-hidden rounded-xl border border-gray-100 bg-white shadow-card', className)}>
      {/* Toolbar */}
      {(searchable || enableSavedViews || tableStorageKey) && (
        <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 px-4 py-3">
          {searchable && (
            <div className="min-w-[200px] flex-1 sm:max-w-xs">
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={labels.searchPlaceholder}
                leftIcon={<SearchIcon size={16} />}
                aria-label={labels.searchPlaceholder}
              />
            </div>
          )}

          <div className="ml-auto flex items-center gap-2">
            {selectedKeys.length > 0 && (
              <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                {interpolate(labels.selected, { count: String(selectedKeys.length) })}
              </span>
            )}

            {tableStorageKey && (
              <div className="relative" ref={columnsMenuRef}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowColumnsMenu((v) => !v)}
                  aria-expanded={showColumnsMenu}
                >
                  <EyeIcon size={16} />
                  {labels.columns}
                </Button>
                {showColumnsMenu && (
                  <div className="absolute right-0 z-20 mt-1 w-56 rounded-lg border border-gray-200 bg-white py-2 shadow-lg">
                    <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {labels.showColumns}
                    </p>
                    {columns.map((col) => (
                      <label
                        key={col.key}
                        className="flex cursor-pointer items-center gap-2 px-3 py-1.5 hover:bg-gray-50"
                      >
                        <Checkbox
                          checked={visibleColumns.includes(col.key)}
                          onChange={() => {
                            setVisibleColumns((prev) =>
                              prev.includes(col.key)
                                ? prev.filter((k) => k !== col.key)
                                : [...prev, col.key],
                            );
                          }}
                        />
                        <span className="text-sm text-gray-700">{col.label}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

            {enableSavedViews && tableStorageKey && (
              <div className="relative" ref={viewsMenuRef}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowViewsMenu((v) => !v)}
                  aria-expanded={showViewsMenu}
                >
                  <SettingsIcon size={16} />
                  {labels.views}
                </Button>
                {showViewsMenu && (
                  <div className="absolute right-0 z-20 mt-1 w-72 rounded-lg border border-gray-200 bg-white p-3 shadow-lg">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {labels.savedViews}
                    </p>
                    {savedViews.length === 0 ? (
                      <p className="mt-2 text-sm text-gray-500">{labels.noSavedViews}</p>
                    ) : (
                      <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto">
                        {savedViews.map((view) => (
                          <li key={view.name} className="flex items-center gap-1">
                            <button
                              type="button"
                              className="flex-1 rounded px-2 py-1.5 text-left text-sm hover:bg-gray-50"
                              onClick={() => applyView(view)}
                            >
                              {view.name}
                            </button>
                            <button
                              type="button"
                              className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                              onClick={() => deleteView(view.name)}
                              aria-label={`Delete ${view.name}`}
                            >
                              <XIcon size={14} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 flex gap-2 border-t border-gray-100 pt-3">
                      <Input
                        value={viewNameInput}
                        onChange={(e) => setViewNameInput(e.target.value)}
                        placeholder={labels.viewName}
                        className="h-8 text-sm"
                      />
                      <Button size="sm" onClick={saveCurrentView} disabled={!viewNameInput.trim()}>
                        {labels.save}
                      </Button>
                    </div>
                    <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={resetView}>
                      {labels.reset}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {toolbarExtra && (
        <div className="border-b border-gray-100 px-4 py-2">{toolbarExtra}</div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50 text-left">
              {selectable && (
                <th className="w-10 px-4 py-3">
                  <Checkbox
                    checked={allPageSelected}
                    indeterminate={somePageSelected}
                    onChange={toggleAllOnPage}
                    aria-label={labels.selectAll}
                  />
                </th>
              )}
              {visibleColumnDefs.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'px-4 py-3 font-medium text-gray-600',
                    col.align === 'center' && 'text-center',
                    col.align === 'right' && 'text-right',
                    col.sortable && 'cursor-pointer select-none hover:text-gray-900',
                  )}
                  style={col.width ? { width: col.width } : undefined}
                  onClick={() => col.sortable && handleSort(col.key)}
                  aria-sort={
                    sort?.key === col.key
                      ? sort.direction === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    {col.sortable && sort?.key === col.key && (
                      sort.direction === 'asc'
                        ? <ChevronUpIcon size={14} />
                        : <ChevronDownIcon size={14} />
                    )}
                  </span>
                </th>
              ))}
              {actions && (
                <th className="px-4 py-3 font-medium text-gray-600">{labels.actions}</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              Array.from({ length: skeletonRows }).map((_, i) => (
                <tr key={`sk-${i}`}>
                  {selectable && (
                    <td className="px-4 py-3">
                      <Skeleton className="h-4 w-4" />
                    </td>
                  )}
                  {visibleColumnDefs.map((col) => (
                    <td key={col.key} className="px-4 py-3">
                      <Skeleton className="h-4 w-full max-w-[120px]" />
                    </td>
                  ))}
                  {actions && (
                    <td className="px-4 py-3">
                      <Skeleton className="h-8 w-16" />
                    </td>
                  )}
                </tr>
              ))
            ) : displayData.length === 0 ? (
              <tr>
                <td
                  colSpan={
                    visibleColumnDefs.length + (selectable ? 1 : 0) + (actions ? 1 : 0)
                  }
                >
                  <EmptyState
                    icon={emptyIcon}
                    title={labels.emptyTitle}
                    description={emptyDescription}
                    className="border-0 shadow-none"
                  />
                </td>
              </tr>
            ) : (
              displayData.map((row, index) => {
                const key = getRowKey(row, index, rowKey);
                const selected = selectedKeys.includes(key);
                return (
                  <tr
                    key={key}
                    className={cn(
                      'transition-colors',
                      onRowClick && 'cursor-pointer',
                      selected ? 'bg-primary-50/50' : 'hover:bg-gray-50',
                    )}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                  >
                    {selectable && (
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selected}
                          onChange={() => toggleRow(key)}
                        />
                      </td>
                    )}
                    {visibleColumnDefs.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          'px-4 py-3 text-gray-700',
                          col.align === 'center' && 'text-center',
                          col.align === 'right' && 'text-right',
                        )}
                      >
                        {col.render ? col.render(row, index) : cellText(getCellValue(row, col.key)) || '—'}
                      </td>
                    ))}
                    {actions && (
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        {actions(row)}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination footer */}
      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-600">
          <p>
            {labels.showing}{' '}
            <span className="font-medium text-gray-900">{rangeStart}</span>{' '}
            {labels.to}{' '}
            <span className="font-medium text-gray-900">{rangeEnd}</span>{' '}
            {labels.of}{' '}
            <span className="font-medium text-gray-900">{pagination.total}</span>{' '}
            {labels.results}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {pagination.onPageSizeChange && (
              <div className="flex items-center gap-2">
                <span className="text-gray-500">{labels.rowsPerPage}</span>
                <Select
                  value={String(pagination.pageSize)}
                  onChange={(e) => pagination.onPageSizeChange?.(Number(e.target.value))}
                  className="h-8 w-20"
                  options={pageSizeOptions.map((n) => ({
                    value: String(n),
                    label: String(n),
                  }))}
                />
              </div>
            )}

            <div className="flex items-center gap-1">
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => pagination.onPageChange(pagination.page - 1)}
              >
                {labels.previous}
              </Button>
              <span className="px-2 text-gray-500">
                {labels.page} {pagination.page} / {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={pagination.page >= totalPages}
                onClick={() => pagination.onPageChange(pagination.page + 1)}
              >
                {labels.next}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
