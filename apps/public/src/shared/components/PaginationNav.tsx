import Link from 'next/link';
import { getServerT } from '@/shared/i18n/getServerT';


interface Props {
  /** Current page index (0-based) */
  currentPage: number;
  totalPages: number;
  isFirst: boolean;
  isLast: boolean;
  /** Builds href for a page number, e.g. `(page) => \`/dealers?page=${page}\`` */
  hrefForPage: (page: number) => string;
  className?: string;
}

export async function PaginationNav({
  currentPage,
  totalPages,
  isFirst,
  isLast,
  hrefForPage,
  className,
}: Props) {
  const t = await getServerT();

  if (totalPages <= 1) return null;

  return (
    <nav
      className={['flex items-center justify-center gap-2', className].filter(Boolean).join(' ')}
      aria-label={t('nav.pagination')}
    >
      {!isFirst && (
        <Link
          href={hrefForPage(currentPage - 1)}
          rel="prev"
          className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          ← {t('action.back')}
        </Link>
      )}
      <span className="text-sm text-gray-500" aria-current="page">
        {currentPage + 1} / {totalPages}
      </span>
      {!isLast && (
        <Link
          href={hrefForPage(currentPage + 1)}
          rel="next"
          className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          {t('action.next')} →
        </Link>
      )}
    </nav>
  );
}
