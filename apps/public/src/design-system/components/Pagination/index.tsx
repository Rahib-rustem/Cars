/**
 * Pagination — app-specific pagination UI for car listings pages.
 */
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Button, cn } from '@cars/ui';
import { useI18n } from '@/shared/contexts/I18nContext';

interface PaginationProps {
  currentPage: number;   // 0-based (Spring Boot style)
  totalPages: number;
  className?: string;
}

export function Pagination({ currentPage, totalPages, className }: PaginationProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useI18n();

  if (totalPages <= 1) return null;

  function goTo(page: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(page));
    router.push(`?${params.toString()}`);
  }

  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
    if (totalPages <= 7) return i;
    if (currentPage < 4) return i;
    if (currentPage > totalPages - 5) return totalPages - 7 + i;
    return currentPage - 3 + i;
  });

  return (
    <nav className={cn('flex items-center justify-center gap-1', className)} aria-label={t('nav.pagination')}>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => goTo(currentPage - 1)}
        disabled={currentPage === 0}
      >
        ←
      </Button>

      {pages.map((p) => (
        <Button
          key={p}
          size="sm"
          variant={p === currentPage ? 'primary' : 'secondary'}
          onClick={() => goTo(p)}
          className="min-w-9"
        >
          {p + 1}
        </Button>
      ))}

      <Button
        variant="secondary"
        size="sm"
        onClick={() => goTo(currentPage + 1)}
        disabled={currentPage >= totalPages - 1}
      >
        →
      </Button>
    </nav>
  );
}
