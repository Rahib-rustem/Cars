'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FilterPills,
  EmptyState,
  Alert,
  Button,
  InquiriesLayoutSkeleton,
} from '@/design-system';
import { ChatBubbleIcon, CarIcon, UserIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatTime } from '@cars/shared';
import { getApiErrorMessage } from '@cars/shared/errors';
import { InquiryChatPanel } from '@/shared/components/InquiryChatPanel';
import { ListingImage } from '@/shared/components/ListingImage';
import { dashboardApi } from '../services/dashboardApi';
import { inquiriesApi } from '@/modules/account/services/inquiriesApi';
import { DealerInquiryBar, DealerTemplateBar } from '../components/DealerInquiryBar';
import { AsyncStatus, InquiryFilter, INQUIRY_DEALER_STATUSES } from '@cars/types';
import type { Inquiry, InquiryDealerStatus, Page, ReplyTemplate } from '@cars/types';
import type { FilterOption } from '@/design-system';

type RichInquiry = Inquiry & { carTitle: string; carSlug: string; carImageUrl?: string | null };

export function InquiriesView() {
  const { t, locale } = useI18n();
  const localeTag = locale === 'en' ? 'en-GB' : locale === 'ru' ? 'ru-RU' : 'az-AZ';
  const [page, setPage] = useState<Page<RichInquiry> | null>(null);
  const [pageNum, setPageNum] = useState(0);
  /** Read-state filter or one of the salon's own stages. */
  const [filter, setFilter] = useState<string>(InquiryFilter.ALL);
  const [counts, setCounts] = useState<Record<InquiryDealerStatus, number> | null>(null);
  const [templates, setTemplates] = useState<ReplyTemplate[]>([]);
  /** Threads this salon opened as a buyer on other sellers' listings — they live in
   * /account/inquiries, so the link to them shows only when there is at least one. */
  const [sentCount, setSentCount] = useState(0);
  const T = t as (key: string, params?: Record<string, string>) => string;
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [threads, setThreads] = useState<Record<number, RichInquiry>>({});
  const [loading, setLoading] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [draft, setDraft] = useState('');
  const [sendStatus, setSendStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [sendError, setSendError] = useState('');

  const refreshCounts = useCallback(() => {
    dashboardApi.getInquiryStatusCounts().then(setCounts).catch(() => setCounts(null));
  }, []);

  useEffect(() => {
    refreshCounts();
    dashboardApi.getReplyTemplates().then(setTemplates).catch(() => setTemplates([]));
    inquiriesApi
      .getBuyerInquiries({ size: '1' })
      .then((p) => setSentCount(p.totalElements))
      .catch((err: unknown) => console.warn('Sent-inquiries count failed', err));
  }, [refreshCounts]);

  const FILTER_OPTIONS: FilterOption<string>[] = [
    { value: InquiryFilter.ALL, label: t('common.all') },
    { value: InquiryFilter.UNREAD, label: t('inquiry.unread') },
    ...INQUIRY_DEALER_STATUSES.map((s) => ({
      value: s,
      label: counts ? `${T(`inquiry.dealerStatus.${s}`)} · ${counts[s] ?? 0}` : T(`inquiry.dealerStatus.${s}`),
    })),
  ];

  const load = useCallback(
    (silent = false) => {
      if (!silent) setLoading(true);
      setErrorMessage('');
      const params: Record<string, string> = {
        size: '30',
        page: String(pageNum),
        sort: 'lastMessageAt,desc',
      };
      if (filter === InquiryFilter.UNREAD || filter === InquiryFilter.READ) {
        params.read = String(filter === InquiryFilter.READ);
      } else if ((INQUIRY_DEALER_STATUSES as string[]).includes(filter)) {
        params.status = filter;
      }
      dashboardApi
        .getMyInquiries(params)
        .then((data) => {
          setPage(data);
          setSelectedId((prev) => {
            if (prev && data.content.some((i) => i.id === prev)) return prev;
            if (typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches) {
              return data.content[0]?.id ?? null;
            }
            return silent ? prev : null;
          });
        })
        .catch((err: unknown) => {
          if (!silent) setErrorMessage(getApiErrorMessage(err, t('common.error'), t));
        })
        .finally(() => {
          if (!silent) setLoading(false);
        });
    },
    [filter, pageNum, t],
  );

  useEffect(() => {
    setPageNum(0);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    // background tabs kept polling (~600 requests/hour per open tab, 2026-10-23 audit); the focus
    // listener below re-syncs the moment the tab is back
    const poll = window.setInterval(() => { if (!document.hidden) load(true); }, 12_000);
    const onFocus = () => load(true);
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(poll);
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
      dashboardApi
        .getInquiryThread(selectedId)
        .then(async (full) => {
          if (cancelled) return;
          setThreads((prev) => ({ ...prev, [selectedId]: full }));
          const preview = page?.content.find((i) => i.id === selectedId);
          if (preview && !preview.read) {
            await dashboardApi.markInquiryRead(selectedId).catch(() => null);
            if (cancelled) return;
            setPage((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                content: prev.content.map((i) =>
                  i.id === selectedId ? { ...i, read: true } : i,
                ),
              };
            });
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
    const poll = window.setInterval(() => { if (!document.hidden) fetchThread(true); }, 12_000); // paused in background tabs
    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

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
      const updated = await dashboardApi.postInquiryMessage(selectedId, text);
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
                  read: true,
                  lastMessageAt: updated.lastMessageAt,
                  dealerStatus: updated.dealerStatus ?? i.dealerStatus,
                }
              : i,
          ),
        };
      });
      setDraft('');
      setSendStatus(AsyncStatus.SUCCESS);
      refreshCounts();
    } catch (err: unknown) {
      setSendError(getApiErrorMessage(err, t('common.error'), t));
      setSendStatus(AsyncStatus.ERROR);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className={selectedId != null ? 'hidden lg:block' : 'block'}>
        <h1 className="text-2xl font-bold text-gray-900">{t('dash.inquiries')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('inquiry.inbox.subtitle')}</p>
        {sentCount > 0 && (
          <Link
            href="/account/inquiries"
            className="mt-2 inline-block text-sm font-medium text-primary-600 hover:text-primary-700"
          >
            {T('inquiry.inbox.sentLink', { count: String(sentCount) })} →
          </Link>
        )}
        <div className="mt-4">
          <FilterPills
            options={FILTER_OPTIONS}
            value={filter}
            onChange={(v) => setFilter(v)}
          />
        </div>
      </div>

      {errorMessage && <Alert variant="error">{errorMessage}</Alert>}

      {loading ? (
        <InquiriesLayoutSkeleton />
      ) : !page || page.empty ? (
        <EmptyState icon="💬" title={t('common.noResults')} description={t('inquiry.inbox.empty')} />
      ) : (
        <div className="grid h-[min(70vh,40rem)] min-h-0 grid-rows-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:grid-cols-[22rem_minmax(0,1fr)]">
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
                const trimmedName = inq.contactName.trim();
                // Some buyer accounts have no display name yet (phone-only OTP signup) — their
                // contactName snapshot is the raw phone number. "+9" initials from that read as
                // meaningless/robotic, so fall back to a plain person icon instead.
                const isPhoneLike = /^\+?\d/.test(trimmedName);
                const initials = !isPhoneLike ? trimmedName.slice(0, 2).toUpperCase() || '?' : null;
                return (
                  <li key={inq.id} className="border-b border-gray-100">
                    <Button
                      type="button"
                      variant="ghost"
                      size="auto"
                      onClick={() => setSelectedId(inq.id)}
                      className={`flex w-full items-center gap-3 rounded-none px-3 py-3 text-left ${
                        active ? 'bg-gray-100 hover:bg-gray-100' : ''
                      }`}
                    >
                      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-200 text-sm font-semibold text-gray-600">
                        {initials ?? <UserIcon size={20} />}
                        {!inq.read && (
                          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-primary-600" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[16px] font-medium text-gray-900">
                            {inq.contactName}
                          </span>
                          <time
                            className={`shrink-0 text-[11px] tabular-nums ${
                              !inq.read ? 'font-semibold text-primary-600' : 'text-gray-400'
                            }`}
                          >
                            {formatTime(inq.lastMessageAt ?? inq.createdAt, localeTag)}
                          </time>
                        </div>
                        {/* Car photo trails the title (not a second avatar next to the buyer's
                            name) — it previously sat first in reading order, right under the
                            person avatar, which read as "the car sent this message" rather than
                            a buyer asking about it. */}
                        <div className="mt-0.5 flex min-w-0 items-center gap-2">
                          <p className="min-w-0 flex-1 truncate text-[13px] font-medium text-gray-700">
                            {inq.carTitle}
                          </p>
                          <span className="relative h-6 w-6 shrink-0 overflow-hidden rounded-md bg-gray-100 ring-1 ring-gray-200">
                            {inq.carImageUrl ? (
                              <ListingImage
                                src={inq.carImageUrl}
                                alt={inq.carTitle}
                                fill
                                className="object-cover"
                                sizes="24px"
                              />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center text-gray-400">
                                <CarIcon size={12} />
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2">
                          <p className="min-w-0 flex-1 truncate text-[13px] text-gray-500">{inq.message}</p>
                          {inq.dealerStatus && (
                            <span
                              data-testid={`inquiry-stage-${inq.id}`}
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                inq.dealerStatus === 'NEW' ? 'bg-primary-50 text-primary-700'
                                  : inq.dealerStatus === 'SOLD' ? 'bg-green-50 text-green-700'
                                  : inq.dealerStatus === 'CLOSED' ? 'bg-gray-100 text-gray-500'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {T(`inquiry.dealerStatus.${inq.dealerStatus}`)}
                            </span>
                          )}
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
                <p className="text-base font-medium text-gray-700">
                  {t('inquiry.selectConversation')}
                </p>
                <p className="max-w-xs text-sm text-gray-400">
                  {t('inquiry.selectConversation.hint')}
                </p>
              </div>
            ) : (
              <InquiryChatPanel
                viewer="SELLER"
                counterpartName={selectedPreview.contactName}
                counterpartRole={t('inquiry.role.buyer')}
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
                belowHeader={
                  <DealerInquiryBar
                    inquiry={selectedPreview}
                    onUpdated={(updated) => {
                      setPage((prev) => prev && ({
                        ...prev,
                        content: prev.content.map((i) => (i.id === updated.id
                          ? { ...i, dealerStatus: updated.dealerStatus, dealerNote: updated.dealerNote }
                          : i)),
                      }));
                      refreshCounts();
                    }}
                  />
                }
                aboveComposer={
                  <DealerTemplateBar
                    templates={templates}
                    onInsertTemplate={(body) => setDraft((d) => (d.trim() ? `${d.trimEnd()}\n${body}` : body))}
                  />
                }
              />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
