import { useEffect, useMemo, useState } from 'react';
import {
  useGetModerationQueueQuery,
  useApproveCarMutation,
  useRejectCarMutation,
} from '@/services/endpoints/cars/carsApi';
import type { AdminCar, CarStatus } from '@cars/types';
import { LISTING_BADGE_LABEL_KEYS, type ListingBadgeKey } from '@cars/shared/listing-badges';
import type { TranslationKey } from '@cars/shared/i18n';
import { Button, Badge, EmptyState, Card, CardBody, ModerationCardsSkeleton, FilterPills, type FilterOption } from '@cars/ui/components';
import { ListingFeatureBadges } from '@cars/ui/listing-badges';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { CheckIcon, EyeIcon, XCircleIcon } from '@cars/ui/icons';
import { formatPrice, formatShortDate } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { PermissionGate } from '@/shared/components/PermissionGate';
import { IconAction } from '@/shared/components/IconAction';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { Modal, useToast } from '@cars/ui/overlays';
import { CarDetailModal } from '@/modules/cars/components/CarDetailModal';
import { CarFormModal } from '@/modules/cars/components/CarFormModal';
import {
  DEFAULT_REJECT_PRESET,
  RejectReasonFields,
  resolveRejectReason,
  type RejectPresetId,
} from '@/modules/moderation/components/RejectReasonFields';

type ViewMode = 'cards' | 'table';

function badgeLabel(key: ListingBadgeKey): string {
  return t(LISTING_BADGE_LABEL_KEYS[key] as TranslationKey);
}

const STATUS_OPTIONS: FilterOption<CarStatus>[] = [
  { value: 'PENDING_REVIEW', label: t('status.pending') },
  { value: 'ACTIVE', label: t('status.active') },
  { value: 'REJECTED', label: t('status.rejected') },
  { value: 'ARCHIVED', label: t('status.archived') },
  { value: 'SOLD', label: t('status.sold') },
];

function sellerLabel(car: AdminCar): string {
  if (car.dealerName) {
    return car.dealerVerified ? `${car.dealerName} ✓` : car.dealerName;
  }
  return car.ownerName || t('car.seller.private');
}

export function ModerationView() {
  const table = useServerTable(20);
  const toast = useToast();
  const [status, setStatus] = useState<CarStatus>('PENDING_REVIEW');

  useEffect(() => {
    table.setPage(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const {
    data: page,
    isLoading,
    isFetching,
  } = useGetModerationQueueQuery(
    { ...table.queryParams, status },
    { refetchOnMountOrArgChange: true },
  );
  const [approveCar] = useApproveCarMutation();
  const [rejectCar] = useRejectCarMutation();
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [rejectTarget, setRejectTarget] = useState<number | null>(null);
  const [rejectPreset, setRejectPreset] = useState<RejectPresetId>(DEFAULT_REJECT_PRESET);
  const [customRejectReason, setCustomRejectReason] = useState('');
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [editing, setEditing] = useState<AdminCar | null>(null);

  function openReject(id: number) {
    setRejectTarget(id);
    setRejectPreset(DEFAULT_REJECT_PRESET);
    setCustomRejectReason('');
  }

  async function approve(id: number) {
    setActionLoading(id);
    try {
      await approveCar(id).unwrap();
      toast.success(t('toast.mod.approved'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setActionLoading(null);
    }
  }

  async function confirmReject() {
    const reason = resolveRejectReason(rejectPreset, customRejectReason);
    if (!rejectTarget || !reason) return;
    setActionLoading(rejectTarget);
    try {
      await rejectCar({ id: rejectTarget, reason }).unwrap();
      toast.success(t('toast.mod.rejected'));
      setRejectTarget(null);
      setRejectPreset(DEFAULT_REJECT_PRESET);
      setCustomRejectReason('');
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setActionLoading(null);
    }
  }

  const columns = useMemo<DataTableColumn<AdminCar>[]>(
    () => [
      {
        key: 'make',
        label: t('car.make'),
        sortable: true,
        render: (car) => `${car.make} ${car.model} ${car.year}`,
      },
      {
        key: 'price',
        label: t('car.price'),
        sortable: true,
        render: (car) => formatPrice(car.price),
      },
      {
        key: 'dealerName',
        label: t('car.seller'),
        sortable: true,
        render: (car) => sellerLabel(car),
      },
      {
        key: 'moderationDecision',
        label: t('admin.mod.aiDecision'),
        render: (car) => car.moderationDecision ?? '—',
      },
      {
        key: 'moderationProvider',
        label: t('admin.mod.aiProvider'),
        render: (car) => car.moderationProvider ?? '—',
      },
      {
        key: 'moderationConfidence',
        label: t('admin.mod.aiConfidence'),
        render: (car) =>
          car.moderationConfidence != null ? String(car.moderationConfidence) : '—',
      },
      {
        key: 'createdAt',
        label: t('admin.users.registered'),
        sortable: true,
        render: (car) => formatShortDate(car.createdAt),
      },
    ],
    [],
  );

  const loading = isLoading || isFetching;
  const empty = !page || page.empty;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.mod.title')}</h1>
        <div className="flex items-center gap-2">
          {page && (
            <Badge variant={status === 'PENDING_REVIEW' ? 'orange' : 'gray'}>
              {status === 'PENDING_REVIEW'
                ? t('admin.mod.waiting', { count: String(page.totalElements) })
                : t('common.total', { count: String(page.totalElements) })}
            </Badge>
          )}
          <Button
            size="sm"
            variant={viewMode === 'cards' ? 'primary' : 'secondary'}
            onClick={() => setViewMode('cards')}
          >
            {t('admin.mod.view.cards')}
          </Button>
          <Button
            size="sm"
            variant={viewMode === 'table' ? 'primary' : 'secondary'}
            onClick={() => setViewMode('table')}
          >
            {t('admin.mod.view.table')}
          </Button>
        </div>
      </div>

      <FilterPills options={STATUS_OPTIONS} value={status} onChange={(v) => setStatus(v as CarStatus)} />

      {viewMode === 'table' ? (
        <DataTable
          columns={columns}
          data={page?.content ?? []}
          labels={getTableLabels()}
          loading={loading}
          emptyIcon="✅"
          emptyDescription={status === 'PENDING_REVIEW' ? t('admin.mod.empty.desc') : t('common.noResults')}
          storageKey="admin-moderation"
          serverSide
          searchValue={table.search}
          onSearchChange={table.setSearch}
          sort={table.sort}
          onSortChange={table.setSort}
          pagination={table.paginationProps(page)}
          rowKey="id"
          onRowClick={(car) => setViewingId(car.id)}
          actions={(car) => (
            <div className="flex flex-nowrap items-center gap-1">
              <IconAction title={t('action.view')} onClick={() => setViewingId(car.id)}>
                <EyeIcon size={16} />
              </IconAction>
              <PermissionGate permission="moderation.update">
                <IconAction
                  title={t('action.reject')}
                  onClick={() => openReject(car.id)}
                  isLoading={actionLoading === car.id}
                >
                  <XCircleIcon size={16} />
                </IconAction>
                <IconAction
                  title={t('action.approve')}
                  variant="primary"
                  onClick={() => approve(car.id)}
                  isLoading={actionLoading === car.id}
                >
                  <CheckIcon size={16} />
                </IconAction>
              </PermissionGate>
            </div>
          )}
        />
      ) : loading ? (
        <ModerationCardsSkeleton />
      ) : empty ? (
        <EmptyState
          icon="✅"
          title={status === 'PENDING_REVIEW' ? t('admin.mod.empty') : t('common.noResults')}
          description={status === 'PENDING_REVIEW' ? t('admin.mod.empty.desc') : undefined}
        />
      ) : (
        <>
          <div className="space-y-3">
            {page.content.map((car) => (
              <Card key={car.id}>
                <CardBody>
                  <div className="flex items-start justify-between gap-4">
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-auto min-w-0 flex-1 flex-col items-stretch justify-start rounded-none p-0 text-left hover:bg-transparent"
                      onClick={() => setViewingId(car.id)}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        {car.primaryImageUrl && (
                          <img
                            src={car.primaryImageUrl}
                            alt=""
                            className="h-14 w-20 shrink-0 rounded-lg object-cover"
                          />
                        )}
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            {car.make} {car.model} {car.year}
                          </h3>
                          <Badge variant="blue">{formatPrice(car.price)}</Badge>
                        </div>
                      </div>
                      <p className="mt-1 text-sm text-gray-500">
                        {sellerLabel(car)}
                        <span className="ml-2 text-xs text-gray-400">
                          · {car.dealerId ? t('admin.cars.seller.salon') : t('admin.cars.seller.private')}
                        </span>
                      </p>
                      <div className="mt-2">
                        <ListingFeatureBadges car={car} getLabel={badgeLabel} requireVerifiedDealerForShowroom={false} />
                      </div>
                      {(car.moderationDecision || car.moderationProvider) && (
                        <p className="mt-2 text-xs text-gray-500">
                          {t('admin.mod.aiDecision')}: {car.moderationDecision ?? '—'}
                          {car.moderationProvider ? ` · ${car.moderationProvider}` : ''}
                          {car.moderationConfidence != null
                            ? ` · ${t('admin.mod.aiConfidence')}: ${car.moderationConfidence}`
                            : ''}
                        </p>
                      )}
                      {car.moderationProvider === 'price_outlier' && car.moderationRawJson && (
                        <p className="mt-1 text-xs text-amber-700">
                          {t('admin.mod.priceOutlier')}: {car.moderationRawJson}
                        </p>
                      )}
                      {car.rejectionReason && (
                        <p className="mt-1 text-xs text-red-600">{car.rejectionReason}</p>
                      )}
                      <p className="mt-2 text-xs text-gray-400">{formatShortDate(car.createdAt)}</p>
                    </Button>
                    <div className="flex shrink-0 items-center gap-1">
                      <IconAction title={t('action.view')} onClick={() => setViewingId(car.id)}>
                        <EyeIcon size={16} />
                      </IconAction>
                      <PermissionGate permission="moderation.update">
                        <IconAction
                          title={t('action.reject')}
                          onClick={() => openReject(car.id)}
                          isLoading={actionLoading === car.id}
                        >
                          <XCircleIcon size={16} />
                        </IconAction>
                        <IconAction
                          title={t('action.approve')}
                          variant="primary"
                          onClick={() => approve(car.id)}
                          isLoading={actionLoading === car.id}
                        >
                          <CheckIcon size={16} />
                        </IconAction>
                      </PermissionGate>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
          {page.totalPages > 1 && (
            <div className="flex justify-center gap-2 pt-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={page.first}
                onClick={() => table.setPage(table.page - 1)}
              >
                {t('common.previous')}
              </Button>
              <span className="flex items-center text-sm text-gray-500">
                {t('common.page')} {page.number + 1} / {page.totalPages}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={page.last}
                onClick={() => table.setPage(table.page + 1)}
              >
                {t('common.next')}
              </Button>
            </div>
          )}
        </>
      )}

      <Modal
        open={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        title={t('admin.mod.reject.reason')}
      >
        <div className="space-y-4">
          <RejectReasonFields
            presetId={rejectPreset}
            customReason={customRejectReason}
            onPresetChange={setRejectPreset}
            onCustomChange={setCustomRejectReason}
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>
              {t('action.cancel')}
            </Button>
            <Button
              onClick={confirmReject}
              disabled={!resolveRejectReason(rejectPreset, customRejectReason)}
              isLoading={actionLoading === rejectTarget}
            >
              {t('action.reject')}
            </Button>
          </div>
        </div>
      </Modal>

      {viewingId != null && (
        <CarDetailModal
          carId={viewingId}
          onClose={() => setViewingId(null)}
          onEdit={(car) => {
            setViewingId(null);
            setEditing(car);
          }}
        />
      )}
      {editing && <CarFormModal car={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
