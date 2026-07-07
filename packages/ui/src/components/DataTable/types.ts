import type { ReactNode } from 'react';

export interface DataTableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  hidden?: boolean;
  /** Custom cell renderer */
  render?: (row: T, index: number) => ReactNode;
}

export interface DataTablePagination {
  /** 1-based page index for UI */
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

export interface DataTableSort {
  key: string;
  direction: 'asc' | 'desc';
}

export interface DataTableSavedView {
  name: string;
  searchTerm: string;
  visibleColumns: string[];
  sortKey?: string;
  sortDirection?: 'asc' | 'desc';
  pageSize?: number;
}

export interface DataTableLabels {
  searchPlaceholder: string;
  columns: string;
  showColumns: string;
  views: string;
  savedViews: string;
  noSavedViews: string;
  viewName: string;
  save: string;
  reset: string;
  actions: string;
  emptyTitle: string;
  selectAll: string;
  selected: string;
  showing: string;
  to: string;
  of: string;
  results: string;
  rowsPerPage: string;
  previous: string;
  next: string;
  page: string;
  sort: string;
}

export const DEFAULT_TABLE_LABELS: DataTableLabels = {
  searchPlaceholder: 'Search…',
  columns: 'Columns',
  showColumns: 'Show columns',
  views: 'Views',
  savedViews: 'Saved views',
  noSavedViews: 'No saved views',
  viewName: 'View name',
  save: 'Save',
  reset: 'Reset',
  actions: 'Actions',
  emptyTitle: 'No data',
  selectAll: 'Select all',
  selected: '{{count}} selected',
  showing: 'Showing',
  to: 'to',
  of: 'of',
  results: 'results',
  rowsPerPage: 'Rows',
  previous: 'Previous',
  next: 'Next',
  page: 'Page',
  sort: 'Sort',
};

export interface DataTableProps<T extends object> {
  columns: DataTableColumn<T>[];
  data: T[];
  labels?: Partial<DataTableLabels>;
  loading?: boolean;
  emptyDescription?: string;
  emptyIcon?: string;
  /** Unique key for persisting column visibility + views */
  storageKey?: string;
  searchable?: boolean;
  filterable?: boolean;
  enableSavedViews?: boolean;
  selectable?: boolean;
  selectedKeys?: Array<string | number>;
  onSelectionChange?: (keys: Array<string | number>) => void;
  /** Persist row selection in localStorage */
  selectionStorageKey?: string;
  pagination?: DataTablePagination;
  pageSizeOptions?: number[];
  sort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort | null) => void;
  /** When true, skip client-side filtering (search handled by server) */
  serverSide?: boolean;
  /** Controlled search input value */
  searchValue?: string;
  onSearchChange?: (term: string) => void;
  /** Extra toolbar content (e.g. bulk actions) rendered below search row */
  toolbarExtra?: ReactNode;
  onRowClick?: (row: T) => void;
  actions?: (row: T) => ReactNode;
  rowKey?: keyof T | ((row: T, index: number) => string | number);
  className?: string;
}
