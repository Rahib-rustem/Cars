import { Suspense } from 'react';
import { dealersApi } from '../services/dealersApi';
import { DealerCard, DealerCardSkeleton } from '../components/DealerCard';
import { EmptyState } from '@cars/ui/components';
import { getT } from '@cars/shared/i18n';
import { PaginationNav } from '@/shared/components/PaginationNav';
import type { Page, DealerPublic } from '@cars/types';

const t = getT('az');

async function DealersGrid({ page }: { page: number }) {
  let result: Page<DealerPublic> = {
    content: [], totalElements: 0, totalPages: 0, number: 0,
    size: 12, first: true, last: true, empty: true,
  };

  try {
    result = await dealersApi.getAll({ page, size: 12, sort: 'createdAt,desc' });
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
          hrefForPage={(page) => `/dealers?page=${page}`}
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

export function DealersListView({ searchParams }: Props) {
  const page = Number(searchParams.page ?? '0') || 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{t('dealers.page.title')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('dealers.page.desc')}</p>
      </div>
      <Suspense fallback={<DealersGridSkeleton />}>
        <DealersGrid page={page} />
      </Suspense>
    </div>
  );
}
