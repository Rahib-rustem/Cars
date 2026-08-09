import { Suspense } from 'react';
import { serverApiGet } from '@/shared/libs/api/server';
import { DealerCard, DealerCardSkeleton } from '../components/DealerCard';
import { Button, EmptyState, Input, Select } from '@/design-system';
import { getServerT } from '@/shared/i18n/getServerT';
import { PaginationNav } from '@/shared/components/PaginationNav';
import type { Page, DealerPublic } from '@cars/types';


function buildSort(sortKey: string): string {
  switch (sortKey) {
    case 'listings_desc':
      return 'createdAt,desc';
    case 'listings_asc':
      return 'createdAt,asc';
    case 'name_desc':
      return 'companyName,desc';
    case 'name_asc':
    default:
      return 'companyName,asc';
  }
}

function hrefFor(page: number, search: string, sort: string) {
  const params = new URLSearchParams();
  if (page > 0) params.set('page', String(page));
  if (search) params.set('search', search);
  if (sort && sort !== 'name_asc') params.set('sort', sort);
  const q = params.toString();
  return q ? `/avtosalonlar?${q}` : '/avtosalonlar';
}

async function DealersGrid({
  page,
  search,
  sort,
}: {
  page: number;
  search: string;
  sort: string;
}) {
  const t = await getServerT();

  let result: Page<DealerPublic> = {
    content: [], totalElements: 0, totalPages: 0, number: 0,
    size: 12, first: true, last: true, empty: true,
  };

  try {
    const qs = new URLSearchParams({
      page: String(page),
      size: '12',
      sort: buildSort(sort),
      ...(search ? { search } : {}),
    });
    result = await serverApiGet<Page<DealerPublic>>(`/dealers?${qs.toString()}`);
  } catch { /* empty */ }

  if (result.empty) {
    return (
      <EmptyState
        icon="🏢"
        title={t('dealers.empty')}
        description={t('dealers.empty.desc')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-gray-500">
        {t('common.total', { count: String(result.totalElements) })}
      </p>
      <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {result.content.map((dealer) => (
          <DealerCard key={dealer.id} dealer={dealer} />
        ))}
      </div>
      {result.totalPages > 1 && (
        <PaginationNav
          currentPage={result.number}
          totalPages={result.totalPages}
          isFirst={result.first}
          isLast={result.last}
          hrefForPage={(p) => hrefFor(p, search, sort)}
        />
      )}
    </div>
  );
}

function DealersGridSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <DealerCardSkeleton key={i} />
      ))}
    </div>
  );
}

interface Props {
  searchParams: Record<string, string>;
}

export async function DealersListView({ searchParams }: Props) {
  const t = await getServerT();

  const page = Number(searchParams.page ?? '0') || 0;
  const search = (searchParams.search ?? '').trim();
  const sort = searchParams.sort ?? 'name_asc';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{t('dealers.page.title')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('dealers.page.desc')}</p>
      </div>

      <form noValidate method="get" className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <Input
            name="search"
            label={t('dealers.search')}
            defaultValue={search}
            placeholder={t('dealers.search.placeholder')}
          />
        </div>
        <div className="w-full sm:w-56">
          <Select
            name="sort"
            label={t('dealers.sort')}
            defaultValue={sort}
            options={[
              { value: 'name_asc', label: t('dealers.sort.nameAsc') },
              { value: 'name_desc', label: t('dealers.sort.nameDesc') },
              { value: 'listings_desc', label: t('dealers.sort.newest') },
            ]}
          />
        </div>
        <Button type="submit" className="sm:mb-0.5">
          {t('action.search')}
        </Button>
      </form>

      <Suspense fallback={<DealersGridSkeleton />}>
        <DealersGrid page={page} search={search} sort={sort} />
      </Suspense>
    </div>
  );
}
