import { Suspense } from 'react';
import { CACHE_TAGS, serverApiGet } from '@/shared/libs/api/server';
import { DealerCard, DealerCardSkeleton } from '../components/DealerCard';
import { AutoServicesBanner } from '../components/AutoServicesBanner';
import { Button, EmptyState, Input } from '@/design-system';
import { getServerT } from '@/shared/i18n/getServerT';
import { PaginationNav } from '@/shared/components/PaginationNav';
import type { Page, DealerPublic } from '@cars/types';

function hrefFor(page: number, search: string) {
  const params = new URLSearchParams();
  if (page > 0) params.set('page', String(page));
  if (search) params.set('search', search);
  const q = params.toString();
  return q ? `/avtosalonlar?${q}` : '/avtosalonlar';
}

async function DealersGrid({
  page,
  search,
}: {
  page: number;
  search: string;
}) {
  const t = await getServerT();

  let result: Page<DealerPublic> = {
    content: [],
    totalElements: 0,
    totalPages: 0,
    number: 0,
    size: 12,
    first: true,
    last: true,
    empty: true,
  };
  let failed = false;

  try {
    const qs = new URLSearchParams({
      page: String(page),
      size: '12',
      sort: 'companyName,asc',
      ...(search ? { search } : {}),
    });
    // which salons are live (`dealers`) and each card's listing count (`cars`)
    result = await serverApiGet<Page<DealerPublic>>(`/dealers?${qs.toString()}`, {
      tags: [CACHE_TAGS.dealers, CACHE_TAGS.cars],
    });
  } catch (err) {
    console.error('[dealers-list] failed to fetch dealers:', err);
    failed = true;
  }

  if (failed) {
    return (
      <EmptyState
        icon="⚠️"
        title={t('common.loadError')}
        description={t('common.loadError.desc')}
      />
    );
  }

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
      <div className="grid grid-cols-2 gap-2 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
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
          hrefForPage={(p) => hrefFor(p, search)}
        />
      )}
    </div>
  );
}

function DealersGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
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
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900">
            {t('autoServices.title')}
          </h1>
          <p className="mt-1 text-sm text-gray-500">{t('autoServices.subtitle')}</p>
        </div>

        <form
          noValidate
          method="get"
          className="flex w-full items-end gap-2 md:max-w-md"
        >
          <div className="min-w-0 flex-1">
            <Input
              name="search"
              label={t('dealers.search')}
              defaultValue={search}
              placeholder={t('dealers.search.placeholder')}
            />
          </div>
          <Button type="submit" className="shrink-0">
            {t('action.search')}
          </Button>
        </form>
      </div>

      <div className="mb-6">
        <AutoServicesBanner />
      </div>

      <Suspense fallback={<DealersGridSkeleton />}>
        <DealersGrid page={page} search={search} />
      </Suspense>
    </div>
  );
}
