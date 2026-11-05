'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  EmptyState,
  Alert,
  InquiriesLayoutSkeleton,
} from '@/design-system';
import { ChatBubbleIcon, CarIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatTime } from '@cars/shared';
import { getApiErrorMessage } from '@cars/shared/errors';
import { InquiryChatPanel } from '@/shared/components/InquiryChatPanel';
import { ListingImage } from '@/shared/components/ListingImage';
import { useInfiniteScroll } from '@/shared/hooks/useInfiniteScroll';
import { AccountShell } from '../components/AccountShell';
import { useInquiriesUnread } from '../contexts/InquiriesUnreadContext';
import { inquiriesApi, type RichInquiry } from '../services/inquiriesApi';
import { AsyncStatus } from '@cars/types';

const POLL_MS = 12_000;
const PAGE_SIZE = 30;

interface PageInfo {
  number: number;
  totalPages: number;
  last: boolean;
}

/** Merges a freshly-fetched page 0 into the accumulated list: updates fields on items
 * already loaded (read state, latest message, …), prepends anything new, and keeps
 * whatever was loaded further down via infinite scroll — a plain replace would otherwise
 * throw away pages 2+ every time the 12s poll refreshes the top of the list. */
function mergeLatest(existing: RichInquiry[], fresh: RichInquiry[]): RichInquiry[] {
  const byId = new Map(existing.map((i) => [i.id, i]));
  for (const inq of fresh) {
    byId.set(inq.id, inq);
  }
  return Array.from(byId.values()).sort((a, b) => {
    const aTime = new Date(a.lastMessageAt ?? a.createdAt).getTime();
    const bTime = new Date(b.lastMessageAt ?? b.createdAt).getTime();
    return bTime - aTime;
  });
}

export function BuyerInquiriesView() {
  const { t, locale } = useI18n();
  const localeTag = locale === 'en' ? 'en-GB' : locale === 'ru' ? 'ru-RU' : 'az-AZ';
  const { decrementLocal } = useInquiriesUnread();
  const [items, setItems] = useState<RichInquiry[]>([]);
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [threads, setThreads] = useState<Record<number, RichInquiry>>({});
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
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
        .getMyInquiries({ size: String(PAGE_SIZE), page: '0', sort: 'lastMessageAt,desc' })
        .then((data) => {
          setItems((prev) => (silent ? mergeLatest(prev, data.content) : data.content));
          setPageInfo({ number: data.number, totalPages: data.totalPages, last: data.last });
          setSelectedId((prev) => {
            if (prev && data.content.some((i) => i.id === prev)) return prev;
            if (!silent && typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches) {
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
    [t],
  );

  const loadMore = useCallback(async () => {
    if (!pageInfo || pageInfo.last) return;
    setLoadingMore(true);
    try {
      const data = await inquiriesApi.getMyInquiries({
        size: String(PAGE_SIZE),
        page: String(pageInfo.number + 1),
        sort: 'lastMessageAt,desc',
      });
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id));
        return [...prev, ...data.content.filter((i) => !seen.has(i.id))];
      });
      setPageInfo({ number: data.number, totalPages: data.totalPages, last: data.last });
    } catch {
      // silent — the sentinel just stays in place and retries on next scroll/poll
    } finally {
      setLoadingMore(false);
    }
  }, [pageInfo]);

  const hasMore = pageInfo != null && !pageInfo.last;
  const sentinelRef = useInfiniteScroll({
    enabled: hasMore && !loading && !loadingMore,
    onLoadMore: loadMore,
  });

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    // background tabs kept polling (~600 requests/hour per open tab, 2026-10-23 audit); the focus
    // listener below re-syncs the moment the tab is back
    const id = window.setInterval(() => { if (!document.hidden) load(true); }, POLL_MS);
    const onFocus = () => load(true);
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [load]);

  const selectedPreview = items.find((i) => i.id === selectedId) ?? null;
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
        .then(async (full) => {
          if (cancelled) return;
          setThreads((prev) => ({ ...prev, [selectedId]: full }));
          if (!full.read) {
            await inquiriesApi.markRead(selectedId).catch(() => null);
            if (cancelled) return;
            decrementLocal();
            setItems((prev) => prev.map((i) => (i.id === selectedId ? { ...i, read: true } : i)));
          }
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
    const poll = window.setInterval(() => { if (!document.hidden) fetchThread(true); }, POLL_MS); // paused in background tabs
    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, [selectedId, t, decrementLocal]);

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
      setItems((prev) =>
        prev.map((i) =>
          i.id === selectedId
            ? { ...i, message: updated.message, lastMessageAt: updated.lastMessageAt }
            : i,
        ),
      );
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
      subtitle={t('inquiry.inbox.myInboxSubtitle')}
      headerClassName={selectedId != null ? 'hidden lg:flex' : undefined}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        {errorMessage && <Alert variant="error">{errorMessage}</Alert>}

        {loading ? (
          <InquiriesLayoutSkeleton />
        ) : items.length === 0 ? (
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
                {items.map((inq) => {
                  const active = selectedId === inq.id;
                  const counterpartRole = inq.viewerRole === 'SELLER' ? 'inquiry.role.buyer' : 'inquiry.role.seller';
                  const label = inq.contactName.trim() || t(counterpartRole);
                  const initials = label.slice(0, 2).toUpperCase() || '?';
                  return (
                    <li key={inq.id} className="border-b border-gray-100">
                      <div className={`flex w-full items-center gap-3 px-3 py-3 ${active ? 'bg-gray-100' : ''}`}>
                        {/* Not overflow-hidden — the unread dot sits partly outside the
                            circle's bounds and would get clipped otherwise. */}
                        <div className="relative shrink-0">
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-200 text-sm font-semibold text-gray-600">
                            {initials}
                          </div>
                          {!inq.read && (
                            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-primary-600" />
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedId(inq.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-[16px] font-medium text-gray-900">{label}</span>
                            <time
                              className={`shrink-0 text-[11px] tabular-nums ${
                                !inq.read ? 'font-semibold text-primary-600' : 'text-gray-400'
                              }`}
                            >
                              {formatTime(inq.lastMessageAt ?? inq.createdAt, localeTag)}
                            </time>
                          </div>
                          <p className="mt-0.5 truncate text-[13px] font-medium text-gray-700">{inq.carTitle}</p>
                          <p className="mt-0.5 truncate text-[13px] text-gray-500">{inq.message}</p>
                        </button>
                        {/* Car thumbnail sits outside the select-conversation button — avoids
                            nested interactive controls (Link inside button). */}
                        <Link
                          href={`/elanlar/${inq.carSlug}`}
                          aria-label={inq.carTitle}
                          className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-gray-100 ring-1 ring-gray-200"
                        >
                          {inq.carImageUrl ? (
                            <ListingImage
                              src={inq.carImageUrl}
                              alt={inq.carTitle}
                              fill
                              className="object-cover"
                              sizes="44px"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-gray-400">
                              <CarIcon size={16} />
                            </span>
                          )}
                        </Link>
                      </div>
                    </li>
                  );
                })}

                {hasMore && (
                  <li aria-hidden>
                    <div ref={sentinelRef} className="h-px w-full" />
                  </li>
                )}

                {loadingMore && (
                  <li className="flex items-center justify-center py-3">
                    <span className="text-xs text-gray-400">{t('common.loading')}</span>
                  </li>
                )}
              </ul>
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
                  <p className="max-w-xs text-sm text-gray-400">{t('inquiry.selectConversation.hint')}</p>
                </div>
              ) : (
                <InquiryChatPanel
                  viewer={selectedPreview.viewerRole ?? 'BUYER'}
                  counterpartName={
                    selectedPreview.contactName.trim() ||
                    t(selectedPreview.viewerRole === 'SELLER' ? 'inquiry.role.buyer' : 'inquiry.role.seller')
                  }
                  counterpartRole={t(
                    selectedPreview.viewerRole === 'SELLER' ? 'inquiry.role.buyer' : 'inquiry.role.seller',
                  )}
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
                  unread={!selectedPreview.read}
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
