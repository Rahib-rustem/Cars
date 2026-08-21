import { useEffect, useMemo, useState } from 'react';
import {
  useGetModerationQueueQuery,
  useApproveCarMutation,
  useRejectCarMutation,
} from '@/services/endpoints/cars/carsApi';
import type { AdminCar, CarStatus } from '@cars/types';
import { Button, Badge, EmptyState, Card, CardBody, ModerationCardsSkeleton, FilterPills, type FilterOption } from '@cars/ui/components';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { CheckIcon, EyeIcon, XCircleIcon } from '@cars/ui/icons';
import { formatDateTime, formatPrice } from '@cars/shared';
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

function moderationDecisionLabel(decision: string | null | undefined): string {
  switch (decision?.toUpperCase()) {
    case 'APPROVE': return t('admin.mod.aiDecision.approve');
    case 'REJECT': return t('admin.mod.aiDecision.reject');
    case 'REVIEW': return t('admin.mod.aiDecision.review');
    case 'FAILED': return t('admin.mod.aiDecision.failed');
    default: return t('admin.mod.aiDecision.pending');
  }
}

function moderationProviderLabel(provider: string | null | undefined): string | null {
  switch (provider) {
    case 'gemini_flash': return t('admin.mod.aiProvider.gemini');
    case 'fallback_gpt': return t('admin.mod.aiProvider.openaiFallback');
    case 'gpt_vision': return 'OpenAI GPT-4o mini Vision';
    case 'openai_moderation': return t('admin.mod.aiProvider.openaiSafety');
    case 'price_outlier': return t('admin.mod.aiProvider.price');
    case 'rules': return t('admin.mod.aiProvider.rules');
    case 'trust_gate': return t('admin.mod.aiProvider.trust');
    default: return provider || null;
  }
}

function confidenceLabel(value: number | null | undefined): string | null {
  if (value == null || !Number.isFinite(value)) return null;
  return `${Math.round(value * 100)}%`;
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
        render: (car) => moderationDecisionLabel(car.moderationDecision),
      },
      {
        key: 'moderationProvider',
        label: t('admin.mod.aiProvider'),
        render: (car) => moderationProviderLabel(car.moderationProvider) ?? '—',
      },
      {
        key: 'moderationConfidence',
        label: t('admin.mod.aiConfidence'),
        render: (car) =>
          confidenceLabel(car.moderationConfidence) ?? '—',
      },
      {
        key: 'createdAt',
        label: t('admin.users.registered'),
        sortable: true,
        render: (car) => formatDateTime(car.createdAt),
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {page.content.map((car) => (
              <Card key={car.id} className="flex min-w-0 flex-col overflow-hidden">
                <button
                  type="button"
                  className="group block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-600"
                  onClick={() => setViewingId(car.id)}
                >
                  <div className="relative h-36 w-full overflow-hidden bg-gray-100 sm:h-40">
                    {car.primaryImageUrl ? (
                      <img
                        src={car.primaryImageUrl}
                        alt={`${car.make} ${car.model}`}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-gray-400">
                        {t('admin.cars.media')}
                      </div>
                    )}
                    <div className="absolute left-3 top-3">
                      <Badge variant={car.status === 'PENDING_REVIEW' ? 'orange' : car.status === 'REJECTED' ? 'red' : 'gray'}>
                        {STATUS_OPTIONS.find((option) => option.value === car.status)?.label ?? car.status}
                      </Badge>
                    </div>
                    <div className="absolute right-3 top-3 rounded-md bg-gray-950/70 px-2 py-1 text-xs font-semibold text-white">
                      #{car.id}
                    </div>
                  </div>
                  <CardBody className="space-y-2.5 p-4">
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-gray-900">
                          {car.make} {car.model} {car.year}
                        </h3>
                        <p className="mt-0.5 text-base font-semibold text-primary-700">{formatPrice(car.price)}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-gray-50 p-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="text-gray-400">{t('car.seller')}</p>
                        <p className="mt-0.5 truncate font-medium text-gray-700">{sellerLabel(car)}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-gray-400">{t('admin.mod.submittedAt')}</p>
                        <time dateTime={car.createdAt} className="mt-0.5 block whitespace-nowrap font-medium text-gray-700">
                          {formatDateTime(car.createdAt)}
                        </time>
                      </div>
                    </div>

                    <div className="space-y-1 border-t border-gray-100 pt-2.5 text-xs text-gray-600">
                      <div className="flex items-center justify-between gap-3">
                        <span>{t('admin.mod.aiDecision')}</span>
                        <span className="text-right font-semibold text-gray-800">
                          {moderationDecisionLabel(car.moderationDecision)}
                        </span>
                      </div>
                      {moderationProviderLabel(car.moderationProvider) && (
                        <div className="flex items-center justify-between gap-3">
                          <span>{t('admin.mod.aiProvider')}</span>
                          <span className="truncate text-right font-medium text-gray-700">
                            {moderationProviderLabel(car.moderationProvider)}
                          </span>
                        </div>
                      )}
                      {confidenceLabel(car.moderationConfidence) && (
                        <div className="flex items-center justify-between gap-3">
                          <span>{t('admin.mod.aiConfidence')}</span>
                          <span className="font-medium text-gray-700">{confidenceLabel(car.moderationConfidence)}</span>
                        </div>
                      )}
                    </div>

                    {car.moderationProvider === 'price_outlier' && car.moderationRawJson && (
                      <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        {t('admin.mod.priceOutlier')}: {car.moderationRawJson}
                      </p>
                    )}
                    {car.rejectionReason && (
                      <p className="line-clamp-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                        {car.rejectionReason}
                      </p>
                    )}
                  </CardBody>
                </button>
                <div className="mt-auto flex items-center justify-end gap-1 border-t border-gray-100 px-4 py-3">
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
