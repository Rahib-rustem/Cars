'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  EmptyState,
  Alert,
  Button,
  InquiriesLayoutSkeleton,
} from '@/design-system';
import { ChatBubbleIcon, CarIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatTime } from '@cars/shared';
import { getApiErrorMessage } from '@cars/shared/errors';
import { InquiryChatPanel } from '@/shared/components/InquiryChatPanel';
import { ListingImage } from '@/shared/components/ListingImage';
import { AccountShell } from '../components/AccountShell';
import { inquiriesApi, type RichInquiry } from '../services/inquiriesApi';
import { AsyncStatus } from '@cars/types';
import type { Page } from '@cars/types';

const POLL_MS = 12_000;

export function BuyerInquiriesView() {
  const { t, locale } = useI18n();
  const localeTag = locale === 'en' ? 'en-GB' : locale === 'ru' ? 'ru-RU' : 'az-AZ';
  const [page, setPage] = useState<Page<RichInquiry> | null>(null);
  const [pageNum, setPageNum] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [threads, setThreads] = useState<Record<number, RichInquiry>>({});
  const [loading, setLoading] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [draft, setDraft] = useState('');
  const [sendStatus, setSendStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [sendError, setSendError] = useState('');

  const load = useCallback(
    (silent = false) => {
      if (!silent) setLoading(true);
      setErrorMessage('');
      inquiriesApi
        .getBuyerInquiries({
          size: '30',
          page: String(pageNum),
          sort: 'lastMessageAt,desc',
        })
        .then((data) => {
          setPage(data);
          setSelectedId((prev) => {
            if (prev && data.content.some((i) => i.id === prev)) return prev;
            if (typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches) {
              return data.content[0]?.id ?? null;
            }
            return prev;
          });
        })
        .catch((err: unknown) => {
          if (!silent) setErrorMessage(getApiErrorMessage(err, t('common.error'), t));
        })
        .finally(() => {
          if (!silent) setLoading(false);
        });
    },
    [pageNum, t],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(() => load(true), POLL_MS);
    const onFocus = () => load(true);
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [load]);

  const selectedPreview = page?.content.find((i) => i.id === selectedId) ?? null;
  const selectedThread = selectedId != null ? threads[selectedId] : null;

  useEffect(() => {
    if (selectedId == null) return;
    let cancelled = false;
    setLoadingThread(true);
    setSendError('');
    setDraft('');
    setSendStatus(AsyncStatus.IDLE);

    const fetchThread = (silent = false) => {
      if (!silent) setLoadingThread(true);
      inquiriesApi
        .getThread(selectedId)
        .then((full) => {
          if (!cancelled) setThreads((prev) => ({ ...prev, [selectedId]: full }));
        })
        .catch((err: unknown) => {
          if (!cancelled && !silent) {
            setErrorMessage(getApiErrorMessage(err, t('common.error'), t));
          }
        })
        .finally(() => {
          if (!cancelled && !silent) setLoadingThread(false);
        });
    };

    fetchThread(false);
    const poll = window.setInterval(() => fetchThread(true), POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, [selectedId, t]);

  async function handleSend() {
    if (selectedId == null) return;
    const text = draft.trim();
    if (!text) {
      setSendError(t('inquiry.messageRequired'));
      return;
    }
    setSendStatus(AsyncStatus.LOADING);
    setSendError('');
    try {
      const updated = await inquiriesApi.postMessage(selectedId, text);
      setThreads((prev) => ({ ...prev, [selectedId]: updated }));
      setPage((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          content: prev.content.map((i) =>
            i.id === selectedId
              ? {
                  ...i,
                  message: updated.message,
                  lastMessageAt: updated.lastMessageAt,
                }
              : i,
          ),
        };
      });
      setDraft('');
      setSendStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setSendError(getApiErrorMessage(err, t('common.error'), t));
      setSendStatus(AsyncStatus.ERROR);
    }
  }

  return (
    <AccountShell
      title={t('account.inquiries')}
      subtitle={t('inquiry.inbox.buyerSubtitle')}
      headerClassName={selectedId != null ? 'hidden lg:flex' : undefined}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        {errorMessage && <Alert variant="error">{errorMessage}</Alert>}

        {loading ? (
          <InquiriesLayoutSkeleton />
        ) : !page || page.empty ? (
          <EmptyState icon="💬" title={t('common.noResults')} description={t('inquiry.inbox.empty')} />
        ) : (
          <div className="grid h-[min(55vh,32rem)] min-h-0 grid-rows-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:grid-cols-[22rem_minmax(0,1fr)]">
            <aside
              className={`min-h-0 flex-col overflow-hidden lg:border-r lg:border-gray-200 ${
                selectedId != null ? 'hidden lg:flex' : 'flex'
              }`}
            >
              <div className="shrink-0 border-b border-gray-100 bg-white px-4 py-3">
                <p className="text-sm font-semibold text-gray-900">{t('inquiry.inbox.conversations')}</p>
              </div>
              <ul className="min-h-0 flex-1 overflow-y-auto">
                {page.content.map((inq) => {
                  const active = selectedId === inq.id;
                  const label = inq.contactName.trim() || t('inquiry.role.seller');
                  const initials = label.slice(0, 2).toUpperCase() || '?';
                  return (
                    <li key={inq.id} className="border-b border-gray-100">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setSelectedId(inq.id)}
                        className={`h-auto w-full justify-start rounded-none px-3 py-3 text-left ${
                          active ? 'bg-gray-100 hover:bg-gray-100' : ''
                        }`}
                      >
                        <div className="flex w-full items-center gap-3">
                          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-200 text-sm font-semibold text-gray-600">
                            {initials}
                            {inq.awaitingYourReply && (
                              <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-primary-600" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="truncate text-[16px] font-medium text-gray-900">{label}</span>
                              <time
                                className={`shrink-0 text-[11px] tabular-nums ${
                                  inq.awaitingYourReply ? 'font-semibold text-primary-600' : 'text-gray-400'
                                }`}
                              >
                                {formatTime(inq.lastMessageAt ?? inq.createdAt, localeTag)}
                              </time>
                            </div>
                            <div className="mt-0.5 flex min-w-0 items-center gap-2">
                              <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-md bg-gray-100 ring-1 ring-gray-200">
                                {inq.carImageUrl ? (
                                  <ListingImage
                                    src={inq.carImageUrl}
                                    alt={inq.carTitle}
                                    fill
                                    className="object-cover"
                                    sizes="32px"
                                  />
                                ) : (
                                  <span className="flex h-full w-full items-center justify-center text-gray-400">
                                    <CarIcon size={14} />
                                  </span>
                                )}
                              </span>
                              <p className="min-w-0 flex-1 truncate text-[13px] font-medium text-gray-700">
                                {inq.carTitle}
                              </p>
                            </div>
                            <p className="mt-0.5 truncate text-[13px] text-gray-500">{inq.message}</p>
                          </div>
                        </div>
                      </Button>
                    </li>
                  );
                })}
              </ul>
              {page.totalPages > 1 && (
                <div className="flex shrink-0 items-center justify-between gap-2 border-t border-gray-100 px-3 py-2 text-xs text-gray-500">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={page.first}
                    onClick={() => setPageNum((p) => p - 1)}
                  >
                    {t('common.previous')}
                  </Button>
                  <span>
                    {page.number + 1}/{page.totalPages}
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
            </aside>

            <section
              className={`min-h-0 min-w-0 overflow-hidden ${
                selectedId == null
                  ? 'hidden lg:flex lg:items-center lg:justify-center lg:bg-gray-50'
                  : 'relative flex h-full min-h-0 flex-col'
              }`}
            >
              {selectedId == null || !selectedPreview ? (
                <div className="hidden flex-col items-center gap-2 px-8 text-center lg:flex">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                    <ChatBubbleIcon size={28} />
                  </div>
                  <p className="text-base font-medium text-gray-700">{t('inquiry.selectConversation')}</p>
                  <p className="max-w-xs text-sm text-gray-400">{t('inquiry.selectConversation.buyerHint')}</p>
                </div>
              ) : (
                <InquiryChatPanel
                  viewer="BUYER"
                  counterpartName={selectedPreview.contactName.trim() || t('inquiry.role.seller')}
                  counterpartRole={t('inquiry.role.seller')}
                  listingHref={`/elanlar/${selectedPreview.carSlug}`}
                  listingLabel={selectedPreview.carTitle}
                  messages={selectedThread?.messages ?? []}
                  draft={draft}
                  onDraftChange={setDraft}
                  onSend={() => void handleSend()}
                  sending={sendStatus === AsyncStatus.LOADING}
                  error={sendError || undefined}
                  loading={loadingThread || !selectedThread}
                  phone={selectedPreview.contactPhone}
                  email={selectedPreview.contactEmail}
                  onBack={() => setSelectedId(null)}
                  variant="page"
                  className="absolute inset-0 h-auto max-h-none min-h-0"
                />
              )}
            </section>
          </div>
        )}
      </div>
    </AccountShell>
  );
}
