'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { PageLoader, FilterPills, EmptyState, Alert, Badge, Button } from '@/design-system';
import { ChatBubbleIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatShortDate } from '@cars/shared';
import { getApiErrorMessage } from '@cars/shared/errors';
import { dashboardApi } from '../services/dashboardApi';
import { InquiryFilter } from '@cars/types';
import type { Inquiry, Page } from '@cars/types';
import type { FilterOption } from '@cars/ui/components';

type RichInquiry = Inquiry & { carTitle: string; carSlug: string };

export function InquiriesView() {
  const { t } = useI18n();
  const [page, setPage] = useState<Page<RichInquiry> | null>(null);
  const [pageNum, setPageNum] = useState(0);
  const [filter, setFilter] = useState<InquiryFilter>(InquiryFilter.ALL);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const FILTER_OPTIONS: FilterOption<InquiryFilter>[] = [
    { value: InquiryFilter.ALL, label: t('common.all') },
    { value: InquiryFilter.UNREAD, label: t('inquiry.unread') },
    { value: InquiryFilter.READ, label: t('inquiry.read') },
  ];

  const load = useCallback(() => {
    setLoading(true);
    setErrorMessage('');
    const params: Record<string, string> = {
      size: '20',
      page: String(pageNum),
      sort: 'createdAt,desc',
    };
    if (filter !== InquiryFilter.ALL) params.read = String(filter === InquiryFilter.READ);
    dashboardApi.getMyInquiries(params)
      .then(setPage)
      .catch((err: unknown) => setErrorMessage(getApiErrorMessage(err, t('common.error'), t)))
      .finally(() => setLoading(false));
  }, [filter, pageNum, t]);

  useEffect(() => {
    setPageNum(0);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleExpand(inq: RichInquiry) {
    if (expanded === inq.id) {
      setExpanded(null);
      return;
    }
    setExpanded(inq.id);
    if (!inq.read) {
      await dashboardApi.markInquiryRead(inq.id).catch(() => null);
      setPage((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          content: prev.content.map((i) => (i.id === inq.id ? { ...i, read: true } : i)),
        };
      });
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">{t('dash.inquiries')}</h1>

      <FilterPills
        options={FILTER_OPTIONS}
        value={filter}
        onChange={(v) => setFilter(v as InquiryFilter)}
      />

      {errorMessage && <Alert variant="error">{errorMessage}</Alert>}

      {loading ? (
        <PageLoader />
      ) : !page || page.empty ? (
        <EmptyState icon="💬" title={t('common.noResults')} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-card">
          <ul className="divide-y divide-gray-50">
            {page.content.map((inq) => {
              const isOpen = expanded === inq.id;
              return (
                <li key={inq.id}>
                  <button
                    type="button"
                    onClick={() => handleExpand(inq)}
                    className={`flex w-full items-start gap-4 px-4 py-4 text-left transition-colors hover:bg-gray-50 ${!inq.read ? 'bg-blue-50/40' : ''}`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-600">
                      <ChatBubbleIcon size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900">{inq.contactName}</span>
                        {!inq.read && <Badge variant="blue">{t('badge.new')}</Badge>}
                      </div>
                      <p className={`mt-0.5 text-sm text-gray-500 ${!isOpen ? 'line-clamp-1' : ''}`}>
                        {inq.message}
                      </p>
                      <Link
                        href={`/cars/${inq.carSlug}`}
                        className="mt-1 inline-block text-xs text-primary-600 hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {inq.carTitle}
                      </Link>
                    </div>
                    <time className="shrink-0 text-xs text-gray-400">
                      {formatShortDate(inq.createdAt)}
                    </time>
                  </button>

                  {isOpen && (
                    <div className="border-t border-gray-50 bg-gray-50/60 px-4 py-4">
                      <p className="whitespace-pre-wrap text-sm text-gray-700">{inq.message}</p>
                      <div className="mt-4 flex flex-wrap gap-4 text-sm">
                        <div>
                          <p className="text-xs text-gray-400">{t('inquiry.email')}</p>
                          <a
                            href={`mailto:${inq.contactEmail}`}
                            className="font-medium text-primary-600 hover:underline"
                          >
                            {inq.contactEmail}
                          </a>
                        </div>
                        {inq.contactPhone && (
                          <div>
                            <p className="text-xs text-gray-400">{t('inquiry.phone')}</p>
                            <a
                              href={`tel:${inq.contactPhone}`}
                              className="font-medium text-primary-600 hover:underline"
                            >
                              {inq.contactPhone}
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-500">
            <span>{t('common.total', { count: String(page.totalElements) })}</span>
            {page.totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page.first}
                  onClick={() => setPageNum((p) => p - 1)}
                >
                  {t('common.previous')}
                </Button>
                <span>
                  {t('common.page')} {page.number + 1} / {page.totalPages}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page.last}
                  onClick={() => setPageNum((p) => p + 1)}
                >
                  {t('common.next')}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
