import { useEffect, useMemo, useState } from 'react';
import {
  useGetDealersQuery,
  useVerifyDealerMutation,
  useDisableDealerMutation,
  useDeleteDealerMutation,
  useGetSalonReviewsQuery,
  useLazyGetDealerQuery,
  useApproveSalonReviewMutation,
  useRejectSalonReviewMutation,
} from '@/services/endpoints/dealers/dealersApi';
import type {
  AdminDealer,
  AdminSalonReview,
  DealerListFilter,
  SalonProfileData,
} from '@cars/types';
import { DealerListFilter as DLF } from '@cars/types';
import {
  Button,
  Badge,
  FilterPills,
  Tabs,
  Input,
  type FilterOption,
} from '@cars/ui/components';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { Modal, useConfirm, useToast } from '@cars/ui/overlays';
import {
  BanIcon,
  BadgeCheckIcon,
  CheckIcon,
  EditIcon,
  EyeIcon,
  TrashIcon,
  XCircleIcon,
} from '@cars/ui/icons';
import { formatShortDate } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { useSidebarPendingCounts } from '@/shared/hooks/useSidebarPendingCounts';
import { ADMIN_UNSEEN_CHANGED_EVENT, getUnseenDealerIds } from '@/shared/utils/adminUnseen';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { PermissionGate } from '@/shared/components/PermissionGate';
import { IconAction } from '@/shared/components/IconAction';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { DealerFormModal } from '@/modules/dealers/components/DealerFormModal';
import { BrandAuthorizationsModal } from '@/modules/dealers/components/BrandAuthorizationsModal';
import { displayEmail } from '@/shared/utils/otpEmail';
import { getApiErrorMessage } from '@/shared/utils/apiError';

const FILTER_OPTIONS: FilterOption<DealerListFilter>[] = [
  { value: DLF.ALL, label: t('common.all') },
  { value: DLF.SHOWROOM, label: t('admin.dealers.businessType.showroom') },
  { value: DLF.IMPORTER, label: t('admin.dealers.businessType.importer') },
];

function filterToParams(filter: DealerListFilter): Record<string, unknown> {
  if (filter === DLF.SHOWROOM) return { businessType: 'SHOWROOM' };
  if (filter === DLF.IMPORTER) return { businessType: 'IMPORTER' };
  return {};
}

function isSalonPending(d: Pick<AdminDealer, 'salonStatus' | 'profileChangeStatus'>): boolean {
  return d.salonStatus === 'PENDING_REVIEW' || d.profileChangeStatus === 'PENDING';
}

function boolLabel(value?: boolean | null): string {
  return value ? t('admin.salon.diff.enabled') : t('admin.salon.diff.disabled');
}

function formatServices(profile?: SalonProfileData | null): string {
  if (!profile) return '—';
  const items: string[] = [];
  if (profile.offersFinancing) items.push(t('dealer.finance'));
  if (profile.offersTradeIn) items.push(t('dealer.tradeIn'));
  if (profile.offersWarranty) items.push(t('dealer.warranty'));
  if (profile.offersTestDrive) items.push(t('dealer.testDrive'));
  return items.length > 0 ? items.join(', ') : t('admin.salon.diff.noServices');
}

function DiffField({
  label,
  published,
  pending,
}: {
  label: string;
  published?: string | null;
  pending?: string | null;
}) {
  const pub = published?.trim() || '—';
  const pen = pending?.trim() || '—';
  const changed = pub !== pen;
  return (
    <div className={`rounded-lg border p-3 text-sm ${changed ? 'border-amber-200 bg-amber-50/50' : 'border-gray-100'}`}>
      <p className="mb-2 font-medium text-gray-700">{label}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <p className="text-xs text-gray-400">{t('admin.salon.diff.published')}</p>
          <p className="mt-0.5 whitespace-pre-wrap text-gray-600">{pub}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400">{t('admin.salon.diff.pending')}</p>
          <p className={`mt-0.5 whitespace-pre-wrap ${changed ? 'font-medium text-gray-900' : 'text-gray-600'}`}>
            {pen}
          </p>
        </div>
      </div>
    </div>
  );
}

function MediaDiff({
  label,
  publishedUrl,
  pendingUrl,
  contain,
}: {
  label: string;
  publishedUrl?: string | null;
  pendingUrl?: string | null;
  contain?: boolean;
}) {
  const changed = (publishedUrl ?? '') !== (pendingUrl ?? '');
  const frame = contain
    ? 'flex h-20 w-20 items-center justify-center rounded-xl border border-gray-100 bg-white p-2'
    : 'h-28 w-full overflow-hidden rounded-xl border border-gray-100 bg-gray-50 sm:h-32';
  const img = contain ? 'max-h-full max-w-full object-contain' : 'h-full w-full object-cover';

  return (
    <div className={`rounded-lg border p-3 text-sm ${changed ? 'border-amber-200 bg-amber-50/50' : 'border-gray-100'}`}>
      <p className="mb-2 font-medium text-gray-700">{label}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1.5 text-xs text-gray-400">{t('admin.salon.diff.published')}</p>
          {publishedUrl ? (
            <div className={frame}>
              <img src={publishedUrl} alt="" className={img} />
            </div>
          ) : (
            <p className="text-gray-400">—</p>
          )}
        </div>
        <div>
          <p className="mb-1.5 text-xs text-gray-400">{t('admin.salon.diff.pending')}</p>
          {pendingUrl ? (
            <div className={frame}>
              <img src={pendingUrl} alt="" className={img} />
            </div>
          ) : (
            <p className="text-gray-400">—</p>
          )}
        </div>
      </div>
    </div>
  );
}

function resolveCoverUrls(
  profile?: SalonProfileData | null,
  fallbackSingle?: string | null,
): string[] {
  const fromList = (profile?.coverPhotoUrls ?? [])
    .map((u) => u?.trim())
    .filter((u): u is string => Boolean(u));
  if (fromList.length > 0) return [...new Set(fromList)];
  const single = (profile?.coverPhotoUrl ?? fallbackSingle)?.trim();
  return single ? [single] : [];
}

function DocThumbGrid({ urls, wide }: { urls?: string[] | null; wide?: boolean }) {
  if (!urls?.length) {
    return <p className="text-sm text-gray-400">—</p>;
  }
  return (
    <div className={`grid gap-2 ${wide ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
      {urls.map((url, index) => (
        <a
          key={`${url}-${index}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="block overflow-hidden rounded-xl border border-gray-100 bg-gray-50"
          onClick={(e) => e.stopPropagation()}
        >
          <img
            src={url}
            alt=""
            className={`w-full object-cover ${wide ? 'aspect-[16/10] min-h-[7rem]' : 'aspect-[4/3]'}`}
          />
        </a>
      ))}
    </div>
  );
}

function CoversDiff({
  published,
  pending,
}: {
  published?: SalonProfileData | null;
  pending?: SalonProfileData | null;
}) {
  const pub = resolveCoverUrls(published);
  const pen = resolveCoverUrls(pending);
  const changed =
    pub.length !== pen.length || pub.some((url, i) => url !== pen[i]);

  return (
    <div className={`rounded-lg border p-3 text-sm ${changed ? 'border-amber-200 bg-amber-50/50' : 'border-gray-100'}`}>
      <p className="mb-2 font-medium text-gray-700">{t('dash.salon.form.cover')}</p>
      {changed && (
        <p className="mb-2 text-xs text-amber-700">
          {t('admin.salon.diff.coversChanged', {
            published: String(pub.length),
            pending: String(pen.length),
          })}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1.5 text-xs text-gray-400">
            {t('admin.salon.diff.published')} ({pub.length})
          </p>
          <DocThumbGrid urls={pub} wide />
        </div>
        <div>
          <p className="mb-1.5 text-xs text-gray-400">
            {t('admin.salon.diff.pending')} ({pen.length})
          </p>
          <DocThumbGrid urls={pen} wide />
        </div>
      </div>
    </div>
  );
}

function SalonReviewDetailModal({
  detail,
  loadingId,
  onClose,
  onReject,
  onApprove,
}: {
  detail: AdminSalonReview;
  loadingId: number | null;
  onClose: () => void;
  onReject: (dealerId: number) => void;
  onApprove: (dealerId: number) => void;
}) {
  const pending = detail.pending;
  const published = detail.published;
  const isChange = detail.kind === 'PROFILE_CHANGE';
  const title = pending?.companyName ?? detail.companyName;

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      className="max-w-2xl"
      bodyClassName="space-y-4"
    >
          {detail.email && displayEmail(detail.email) && (
            <p className="-mt-2 text-sm text-gray-500">{displayEmail(detail.email)}</p>
          )}

          <Badge variant={detail.kind === 'FIRST_SUBMIT' ? 'blue' : 'orange'}>
            {t(`admin.salon.kind.${detail.kind}`)}
          </Badge>

          {isChange ? (
            <div className="space-y-3">
              <p className="text-sm text-gray-600">{t('admin.salon.diff.intro')}</p>
              <DiffField
                label={t('dash.salon.form.companyName')}
                published={published?.companyName}
                pending={pending?.companyName}
              />
              <DiffField
                label={t('dealer.website')}
                published={published?.website}
                pending={pending?.website}
              />
              <DiffField
                label={t('admin.verification.address')}
                published={published?.address}
                pending={pending?.address}
              />
              <DiffField
                label={t('dealer.city')}
                published={published?.city}
                pending={pending?.city}
              />
              <DiffField
                label={t('dash.salon.form.phone')}
                published={published?.phone}
                pending={pending?.phone}
              />
              <DiffField
                label={t('dash.salon.form.description')}
                published={published?.description}
                pending={pending?.description}
              />
              <DiffField
                label={t('dealer.whatsapp')}
                published={published?.whatsapp}
                pending={pending?.whatsapp}
              />
              <DiffField
                label={t('account.workingHours')}
                published={published?.workingHours}
                pending={pending?.workingHours}
              />
              <DiffField
                label={t('dash.verify.form.taxId')}
                published={published?.taxId}
                pending={pending?.taxId}
              />
              <DiffField
                label={t('dash.verify.form.regNo')}
                published={published?.businessRegNo}
                pending={pending?.businessRegNo}
              />
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">{t('dash.salon.section.services')}</p>
                <DiffField
                  label={t('dealer.finance')}
                  published={boolLabel(published?.offersFinancing)}
                  pending={boolLabel(pending?.offersFinancing)}
                />
                <DiffField
                  label={t('dealer.tradeIn')}
                  published={boolLabel(published?.offersTradeIn)}
                  pending={boolLabel(pending?.offersTradeIn)}
                />
                <DiffField
                  label={t('dealer.warranty')}
                  published={boolLabel(published?.offersWarranty)}
                  pending={boolLabel(pending?.offersWarranty)}
                />
                <DiffField
                  label={t('dealer.testDrive')}
                  published={boolLabel(published?.offersTestDrive)}
                  pending={boolLabel(pending?.offersTestDrive)}
                />
              </div>
              <MediaDiff
                label={t('dash.salon.form.logo')}
                publishedUrl={published?.logoUrl}
                pendingUrl={pending?.logoUrl}
                contain
              />
              <CoversDiff published={published} pending={pending} />
            </div>
          ) : (
            <>
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="font-medium text-gray-700">{t('dealer.website')}</p>
                  <p className="text-gray-600">{pending?.website ?? '—'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">{t('admin.verification.address')}</p>
                  <p className="text-gray-600">{pending?.address ?? '—'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">{t('dealer.city')}</p>
                  <p className="text-gray-600">{pending?.city ?? '—'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">{t('dash.salon.form.phone')}</p>
                  <p className="text-gray-600">{pending?.phone ?? detail.phone ?? '—'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">{t('dealer.whatsapp')}</p>
                  <p className="text-gray-600">{pending?.whatsapp ?? '—'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">{t('account.workingHours')}</p>
                  <p className="text-gray-600">{pending?.workingHours ?? '—'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">{t('admin.verification.taxId')}</p>
                  <p className="text-gray-600">{pending?.taxId ?? '—'}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">{t('admin.verification.regNo')}</p>
                  <p className="text-gray-600">{pending?.businessRegNo ?? '—'}</p>
                </div>
              </div>

              <div>
                <p className="mb-1 text-sm font-medium text-gray-700">{t('dash.salon.section.services')}</p>
                <p className="text-sm text-gray-600">{formatServices(pending)}</p>
              </div>

              {pending?.description && (
                <div>
                  <p className="mb-1 text-sm font-medium text-gray-700">{t('dash.salon.form.description')}</p>
                  <p className="whitespace-pre-wrap text-sm text-gray-600">{pending.description}</p>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {pending?.logoUrl && (
                  <div>
                    <p className="mb-1 text-sm font-medium text-gray-700">{t('dash.salon.form.logo')}</p>
                    <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-white p-2">
                      <img
                        src={pending.logoUrl}
                        alt=""
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                  </div>
                )}
              </div>
              {(() => {
                const covers = resolveCoverUrls(pending);
                if (covers.length === 0) return null;
                return (
                  <div>
                    <p className="mb-2 text-sm font-medium text-gray-700">
                      {t('dash.salon.form.cover')} ({covers.length})
                    </p>
                    <DocThumbGrid urls={covers} wide />
                  </div>
                );
              })()}
            </>
          )}

          <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
            <Button variant="secondary" onClick={() => onReject(detail.dealerId)}>
              {t('action.reject')}
            </Button>
            <Button
              onClick={() => onApprove(detail.dealerId)}
              isLoading={loadingId === detail.dealerId}
            >
              {isChange ? t('admin.salon.approveChange') : t('action.approve')}
            </Button>
          </div>
    </Modal>
  );
}

function RejectSalonModal({
  rejectReason,
  setRejectReason,
  loading,
  onClose,
  onConfirm,
}: {
  rejectReason: string;
  setRejectReason: (v: string) => void;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal open onClose={onClose} title={t('admin.verification.rejectTitle')}>
      <div className="space-y-4">
        <Input
          label={t('admin.mod.reject.reason')}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          autoFocus
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {t('action.cancel')}
          </Button>
          <Button onClick={onConfirm} disabled={!rejectReason.trim()} isLoading={loading}>
            {t('action.reject')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function reviewFromDealer(d: AdminDealer): AdminSalonReview {
  const published: SalonProfileData = d.publishedProfile ?? {
    companyName: d.companyName,
    website: d.website,
    address: d.address,
    city: d.city,
    phone: d.phone,
    logoUrl: d.logoUrl,
    coverPhotoUrl: d.coverPhotoUrl,
    coverPhotoUrls: d.coverPhotoUrl ? [d.coverPhotoUrl] : [],
    description: d.description,
  };
  const pending = d.pendingProfile ?? published;
  const publishedCovers = resolveCoverUrls(published, d.coverPhotoUrl);
  const pendingCovers = resolveCoverUrls(pending, d.coverPhotoUrl);
  return {
    dealerId: d.id,
    companyName: d.companyName,
    email: d.email,
    phone: d.phone,
    kind: d.salonStatus === 'PENDING_REVIEW' ? 'FIRST_SUBMIT' : 'PROFILE_CHANGE',
    salonStatus: d.salonStatus ?? 'NONE',
    profileChangeStatus: d.profileChangeStatus ?? 'NONE',
    published: {
      ...published,
      coverPhotoUrls: publishedCovers,
      coverPhotoUrl: publishedCovers[0] ?? null,
    },
    pending: {
      ...pending,
      coverPhotoUrls: pendingCovers,
      coverPhotoUrl: pendingCovers[0] ?? null,
    },
    updatedAt: d.createdAt,
  };
}

function DealersTab({ onEdit }: { onEdit: (dealer: AdminDealer) => void }) {
  const { hasPermission } = usePermissions();
  const canUpdate = hasPermission('dealers.update');
  const { markDealerAsSeen, markSalonReviewAsSeen } = useSidebarPendingCounts();
  const [filter, setFilter] = useState<DealerListFilter>(DLF.ALL);
  const table = useServerTable(20);
  const [verifyDealer] = useVerifyDealerMutation();
  const [disableDealer] = useDisableDealerMutation();
  const [deleteDealer] = useDeleteDealerMutation();
  const [approve] = useApproveSalonReviewMutation();
  const [reject] = useRejectSalonReviewMutation();
  const { data: reviewsPage, refetch: refetchReviews } = useGetSalonReviewsQuery(
    { page: 0, size: 200 },
    { refetchOnMountOrArgChange: true },
  );
  const [fetchDealer] = useLazyGetDealerQuery();
  const confirm = useConfirm();
  const toast = useToast();
  const [rejectTarget, setRejectTarget] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminSalonReview | null>(null);
  const [brandAuthorizationDealerId, setBrandAuthorizationDealerId] = useState<number | null>(null);
  const [seenTick, setSeenTick] = useState(0);
  const unseenDealerIds = useMemo(() => new Set(getUnseenDealerIds()), [seenTick]);

  useEffect(() => {
    const onChange = () => setSeenTick((n) => n + 1);
    window.addEventListener(ADMIN_UNSEEN_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(ADMIN_UNSEEN_CHANGED_EVENT, onChange);
  }, []);

  function viewDealer(d: AdminDealer) {
    markDealerAsSeen(d.id);
    setSeenTick((n) => n + 1);
    onEdit(d);
  }

  function viewBrandAuth(dealerId: number) {
    markDealerAsSeen(dealerId);
    setSeenTick((n) => n + 1);
    setBrandAuthorizationDealerId(dealerId);
  }

  useEffect(() => {
    table.setPage(0);
  }, [filter, table.setPage]);

  const { data: page, isLoading, isFetching } = useGetDealersQuery(
    { ...table.queryParams, ...filterToParams(filter) },
    { refetchOnMountOrArgChange: true },
  );

  const columns = useMemo<DataTableColumn<AdminDealer>[]>(
    () => [
      {
        key: 'companyName',
        label: t('dealer.title'),
        sortable: true,
        render: (d) => (
          <div>
            <p className="inline-flex items-center gap-2 font-medium text-gray-900">
              {d.companyName}
              {unseenDealerIds.has(d.id) && (
                <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" aria-hidden />
              )}
            </p>
            <p className="text-xs text-gray-400">{d.city ?? '—'}</p>
          </div>
        ),
      },
      {
        key: 'email',
        label: t('auth.email'),
        sortable: true,
        render: (d) => displayEmail(d.email) ?? d.phone ?? '—',
      },
      {
        key: 'businessType',
        label: t('admin.dealers.businessType'),
        render: (d) => (
          <Badge variant={d.businessType === 'IMPORTER' ? 'blue' : 'gray'}>
            {t(d.businessType === 'IMPORTER' ? 'admin.dealers.businessType.importer' : 'admin.dealers.businessType.showroom')}
          </Badge>
        ),
      },
      {
        key: 'activeCarsCount',
        label: t('dealer.listings'),
        sortable: true,
        render: (d) => (
          <>
            <span className="font-medium">{d.activeCarsCount}</span>
            <span className="text-gray-400"> / {d.totalCarsCount}</span>
          </>
        ),
      },
      {
        key: 'verified',
        label: t('car.status'),
        sortable: true,
        render: (d) => (
          <div className="flex flex-wrap gap-1">
            <Badge
              variant={
                d.salonStatus === 'ACTIVE'
                  ? 'green'
                  : d.salonStatus === 'READY'
                    ? 'blue'
                    : d.salonStatus === 'PENDING_REVIEW' || d.profileChangeStatus === 'PENDING'
                      ? 'orange'
                      : 'gray'
              }
            >
              {t(`admin.salon.status.${d.salonStatus ?? (d.verified ? 'READY' : 'NONE')}`)}
            </Badge>
            {d.profileChangeStatus === 'PENDING' && (
              <Badge variant="orange">{t('admin.salon.profilePending')}</Badge>
            )}
          </div>
        ),
      },
      {
        key: 'createdAt',
        label: t('admin.users.registered'),
        sortable: true,
        render: (d) => <span className="text-gray-500">{formatShortDate(d.createdAt)}</span>,
      },
    ],
    [unseenDealerIds],
  );

  function findReview(dealerId: number): AdminSalonReview | undefined {
    return reviewsPage?.content.find((r) => r.dealerId === dealerId);
  }

  async function openReview(d: AdminDealer) {
    markDealerAsSeen(d.id);
    markSalonReviewAsSeen(d.id);
    setSeenTick((n) => n + 1);
    try {
      const [freshDealer, reviews] = await Promise.all([
        fetchDealer(d.id).unwrap(),
        refetchReviews(),
      ]);
      const fromQueue = reviews.data?.content.find((r: AdminSalonReview) => r.dealerId === d.id);
      setDetail(fromQueue ?? reviewFromDealer(freshDealer));
    } catch {
      setDetail(findReview(d.id) ?? reviewFromDealer(d));
    }
  }

  async function handleApprove(dealerId: number) {
    setLoadingId(dealerId);
    try {
      await approve(dealerId).unwrap();
      toast.success(t('toast.dealers.verified'));
      setDetail(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setLoadingId(null);
    }
  }

  async function confirmReject() {
    if (!rejectTarget || !rejectReason.trim()) return;
    setLoadingId(rejectTarget);
    try {
      await reject({ dealerId: rejectTarget, reason: rejectReason.trim() }).unwrap();
      setRejectTarget(null);
      setRejectReason('');
      setDetail(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setLoadingId(null);
    }
  }

  async function handleVerify(d: AdminDealer) {
    try {
      await verifyDealer({ id: d.id, tier: 'TIER_2' }).unwrap();
      toast.success(t('toast.dealers.verified'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleDisable(id: number) {
    try {
      await disableDealer(id).unwrap();
      toast.success(t('toast.dealers.disabled'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleDelete(d: AdminDealer) {
    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.dealers.deleteConfirm', { name: d.companyName }),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteDealer(d.id).unwrap();
      toast.success(t('toast.dealers.deleted'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  return (
    <div className="space-y-4">
      <FilterPills
        options={FILTER_OPTIONS}
        value={filter}
        onChange={(v) => setFilter(v as DealerListFilter)}
      />
      <DataTable
        columns={columns}
        data={page?.content ?? []}
        labels={getTableLabels()}
        loading={isLoading || isFetching}
        storageKey="admin-dealers"
        selectable
        serverSide
        searchValue={table.search}
        onSearchChange={table.setSearch}
        sort={table.sort}
        onSortChange={table.setSort}
        pagination={table.paginationProps(page)}
        rowKey="id"
        onRowClick={(d) => {
          if (canUpdate) viewDealer(d);
        }}
        actions={(d) => {
          const pending = isSalonPending(d);
          return (
            <div className="flex flex-nowrap items-center gap-1">
              <PermissionGate permission="dealers.update">
                <IconAction title={t('action.edit')} onClick={() => viewDealer(d)}>
                  <EditIcon size={16} />
                </IconAction>
                <IconAction
                  title={t('admin.dealers.brandAuthorizations')}
                  onClick={() => viewBrandAuth(d.id)}
                >
                  <BadgeCheckIcon size={16} />
                </IconAction>
              </PermissionGate>
              {pending && (
                <PermissionGate permission="dealers.update">
                  <IconAction title={t('admin.salon.review')} onClick={() => openReview(d)}>
                    <EyeIcon size={16} />
                  </IconAction>
                  <IconAction
                    title={t('action.reject')}
                    onClick={() => { setRejectTarget(d.id); setRejectReason(''); }}
                    isLoading={loadingId === d.id}
                  >
                    <XCircleIcon size={16} />
                  </IconAction>
                  <IconAction
                    title={
                      d.profileChangeStatus === 'PENDING'
                        ? t('admin.salon.approveChange')
                        : t('action.approve')
                    }
                    variant="primary"
                    onClick={() => handleApprove(d.id)}
                    isLoading={loadingId === d.id}
                  >
                    <CheckIcon size={16} />
                  </IconAction>
                </PermissionGate>
              )}
              {!d.verified && !pending && (
                <PermissionGate permission="dealers.update">
                  <IconAction title={t('action.verify')} variant="primary" onClick={() => handleVerify(d)}>
                    <BadgeCheckIcon size={16} />
                  </IconAction>
                </PermissionGate>
              )}
              {d.enabled && (
                <PermissionGate permission="dealers.update">
                  <IconAction title={t('action.block')} variant="danger" onClick={() => handleDisable(d.id)}>
                    <BanIcon size={16} />
                  </IconAction>
                </PermissionGate>
              )}
              <PermissionGate permission="dealers.delete">
                <IconAction title={t('action.delete')} variant="danger" onClick={() => handleDelete(d)}>
                  <TrashIcon size={16} />
                </IconAction>
              </PermissionGate>
            </div>
          );
        }}
      />

      {detail && (
        <SalonReviewDetailModal
          detail={detail}
          loadingId={loadingId}
          onClose={() => setDetail(null)}
          onReject={(dealerId) => { setRejectTarget(dealerId); setRejectReason(''); }}
          onApprove={handleApprove}
        />
      )}

      {rejectTarget !== null && (
        <RejectSalonModal
          rejectReason={rejectReason}
          setRejectReason={setRejectReason}
          loading={loadingId === rejectTarget}
          onClose={() => setRejectTarget(null)}
          onConfirm={confirmReject}
        />
      )}
      <BrandAuthorizationsModal
        dealerId={brandAuthorizationDealerId}
        onClose={() => setBrandAuthorizationDealerId(null)}
      />
    </div>
  );
}

function SalonReviewsTab() {
  const table = useServerTable(20);
  const toast = useToast();
  const { markSalonReviewAsSeen } = useSidebarPendingCounts();
  const { data: page, isLoading, isFetching } = useGetSalonReviewsQuery(table.queryParams);
  const [approve] = useApproveSalonReviewMutation();
  const [reject] = useRejectSalonReviewMutation();
  const [rejectTarget, setRejectTarget] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminSalonReview | null>(null);

  const labels = useMemo(
    () => ({
      ...getTableLabels(),
      emptyTitle: t('admin.salon.queue.empty'),
    }),
    [],
  );

  const columns = useMemo<DataTableColumn<AdminSalonReview>[]>(
    () => [
      {
        key: 'companyName',
        label: t('dealer.title'),
        render: (r) => (
          <div>
            <p className="font-medium">{r.pending?.companyName ?? r.companyName}</p>
            <p className="text-xs text-gray-400">{displayEmail(r.email) ?? '—'}</p>
          </div>
        ),
      },
      {
        key: 'kind',
        label: t('admin.salon.kind'),
        render: (r) => (
          <Badge variant={r.kind === 'FIRST_SUBMIT' ? 'blue' : 'orange'}>
            {t(`admin.salon.kind.${r.kind}`)}
          </Badge>
        ),
      },
      {
        key: 'website',
        label: t('dealer.website'),
        render: (r) => {
          const site = r.pending?.website ?? r.published?.website;
          if (!site) return '—';
          return (
            <a
              href={site.startsWith('http') ? site : `https://${site}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-600 hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {site}
            </a>
          );
        },
      },
      {
        key: 'pending',
        label: t('admin.verification.address'),
        render: (r) => r.pending?.address ?? r.published?.address ?? '—',
      },
      {
        key: 'updatedAt',
        label: t('admin.users.registered'),
        render: (r) => (r.updatedAt ? formatShortDate(r.updatedAt) : '—'),
      },
    ],
    [],
  );

  async function handleApprove(dealerId: number) {
    setLoadingId(dealerId);
    try {
      await approve(dealerId).unwrap();
      toast.success(t('toast.dealers.verified'));
      setDetail(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setLoadingId(null);
    }
  }

  async function confirmReject() {
    if (!rejectTarget || !rejectReason.trim()) return;
    setLoadingId(rejectTarget);
    try {
      await reject({ dealerId: rejectTarget, reason: rejectReason.trim() }).unwrap();
      setRejectTarget(null);
      setRejectReason('');
      setDetail(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={page?.content ?? []}
        labels={labels}
        loading={isLoading || isFetching}
        emptyIcon="📋"
        emptyDescription={t('admin.salon.queue.emptyDesc')}
        storageKey="admin-salon-reviews"
        serverSide
        searchable={false}
        pagination={table.paginationProps(page)}
        rowKey="dealerId"
        actions={(r) => (
          <PermissionGate permission="dealers.update">
            <div className="flex flex-nowrap items-center gap-1">
              <IconAction
                title={t('admin.salon.review')}
                onClick={() => {
                  markSalonReviewAsSeen(r.dealerId);
                  setDetail(r);
                }}
              >
                <EyeIcon size={16} />
              </IconAction>
              <IconAction
                title={t('action.reject')}
                onClick={() => { setRejectTarget(r.dealerId); setRejectReason(''); }}
                isLoading={loadingId === r.dealerId}
              >
                <XCircleIcon size={16} />
              </IconAction>
              <IconAction
                title={
                  r.kind === 'PROFILE_CHANGE'
                    ? t('admin.salon.approveChange')
                    : t('action.approve')
                }
                variant="primary"
                onClick={() => handleApprove(r.dealerId)}
                isLoading={loadingId === r.dealerId}
              >
                <CheckIcon size={16} />
              </IconAction>
            </div>
          </PermissionGate>
        )}
      />

      {detail && (
        <SalonReviewDetailModal
          detail={detail}
          loadingId={loadingId}
          onClose={() => setDetail(null)}
          onReject={(dealerId) => { setRejectTarget(dealerId); setRejectReason(''); }}
          onApprove={handleApprove}
        />
      )}

      {rejectTarget !== null && (
        <RejectSalonModal
          rejectReason={rejectReason}
          setRejectReason={setRejectReason}
          loading={loadingId === rejectTarget}
          onClose={() => setRejectTarget(null)}
          onConfirm={confirmReject}
        />
      )}
    </>
  );
}

export function DealersView() {
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission('dealers.create');
  const [tab, setTab] = useState('dealers');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminDealer | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.dealers.title')}</h1>
        {tab === 'dealers' && canCreate && (
          <Button onClick={() => setCreating(true)}>{t('admin.dealers.create')}</Button>
        )}
      </div>

      <Tabs
        tabs={[
          { key: 'dealers', label: t('admin.dealers.tab.all') },
          { key: 'verification', label: t('admin.dealers.tab.salonReviews') },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'dealers' ? (
        <DealersTab onEdit={setEditing} />
      ) : (
        <SalonReviewsTab />
      )}

      {creating && <DealerFormModal onClose={() => setCreating(false)} />}
      {editing && <DealerFormModal dealer={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
