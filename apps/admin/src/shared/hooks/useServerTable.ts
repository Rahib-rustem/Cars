import type { DataTableSort } from '@cars/ui/data-table';
import { useDebouncedValue } from '@cars/ui/hooks/useDebouncedValue';
import type { Page } from '@cars/types';
import { useCallback, useEffect, useMemo, useState } from 'react';

export interface ServerTableQueryParams {
  page: number;
  size: number;
  search?: string;
  sort?: string;
}

export interface ServerTableState {
  page: number;
  pageSize: number;
  search: string;
  setSearch: (term: string) => void;
  sort: DataTableSort | null;
  setSort: (sort: DataTableSort | null) => void;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  queryParams: ServerTableQueryParams;
  paginationProps: (pageData: Page<unknown> | undefined) => {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (pageSize: number) => void;
  };
}

export function useServerTable(initialPageSize = 20): ServerTableState {
  const [page, setPageState] = useState(0);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<DataTableSort | null>(null);
  const debouncedSearch = useDebouncedValue(search, 300);

  const setPage = useCallback((p: number) => setPageState(Math.max(0, p)), []);
  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size);
    setPageState(0);
  }, []);

  useEffect(() => {
    setPageState(0);
  }, [debouncedSearch, sort]);

  const queryParams = useMemo((): ServerTableQueryParams => {
    const params: ServerTableQueryParams = { page, size: pageSize };
    const q = debouncedSearch.trim();
    if (q) params.search = q;
    if (sort) params.sort = `${sort.key},${sort.direction}`;
    return params;
  }, [page, pageSize, debouncedSearch, sort]);

  const paginationProps = useCallback(
    (pageData: Page<unknown> | undefined) => ({
      page: (pageData?.number ?? page) + 1,
      pageSize: pageData?.size ?? pageSize,
      total: pageData?.totalElements ?? 0,
      onPageChange: (uiPage: number) => setPageState(uiPage - 1),
      onPageSizeChange: setPageSize,
    }),
    [page, pageSize, setPageSize],
  );

  return {
    page,
    pageSize,
    search,
    setSearch,
    sort,
    setSort,
    setPage,
    setPageSize,
    queryParams,
    paginationProps,
  };
}
