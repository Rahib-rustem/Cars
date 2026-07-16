import { useEffect, useMemo, useState } from 'react';
import {
  useGetDealersQuery,
  useVerifyDealerMutation,
  useDisableDealerMutation,
  useDeleteDealerMutation,
  useGetSalonReviewsQuery,
  useApproveSalonReviewMutation,
  useRejectSalonReviewMutation,
} from '@/services/endpoints/dealers/dealersApi';
import type { AdminDealer, AdminSalonReview, DealerVerificationFilter } from '@cars/types';
import { DealerVerificationFilter as DVF } from '@cars/types';
import {
  Button,
  Badge,
  FilterPills,
  Tabs,
  Card,
  CardBody,
  Input,
  type FilterOption,
} from '@cars/ui/components';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { useConfirm, useToast } from '@cars/ui/overlays';
import { formatShortDate } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { PermissionGate } from '@/shared/components/PermissionGate';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { DealerFormModal } from '@/modules/dealers/components/DealerFormModal';
import { getApiErrorMessage } from '@/shared/utils/apiError';

const FILTER_OPTIONS: FilterOption<DealerVerificationFilter>[] = [
  { value: DVF.ALL, label: t('common.all') },
  { value: DVF.UNVERIFIED, label: t('admin.dealers.unverified') },
  { value: DVF.VERIFIED, label: t('admin.dealers.verified') },
];

function filterToParams(filter: DealerVerificationFilter): Record<string, unknown> {
  if (filter === DVF.ALL) return {};
  if (filter === DVF.VERIFIED) return { verified: true };
  if (filter === DVF.UNVERIFIED) return { verified: false };
  return {};
}

function DealersTab({ onEdit }: { onEdit: (dealer: AdminDealer) => void }) {
  const { hasPermission } = usePermissions();
  const canUpdate = hasPermission('dealers.update');
  const [filter, setFilter] = useState<DealerVerificationFilter>(DVF.ALL);
  const table = useServerTable(20);
  const [verifyDealer] = useVerifyDealerMutation();
  const [disableDealer] = useDisableDealerMutation();
  const [deleteDealer] = useDeleteDealerMutation();
  const confirm = useConfirm();
  const toast = useToast();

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
            <p className="font-medium text-gray-900">{d.companyName}</p>
            <p className="text-xs text-gray-400">{d.city ?? '—'}</p>
          </div>
        ),
      },
      { key: 'email', label: t('auth.email'), sortable: true },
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
            <Badge variant={d.salonStatus === 'ACTIVE' ? 'green' : d.verified ? 'blue' : 'orange'}>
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
    [],
  );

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
        onChange={(v) => setFilter(v as DealerVerificationFilter)}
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
          if (canUpdate) onEdit(d);
        }}
        actions={(d) => (
          <div className="flex flex-wrap gap-2">
            <PermissionGate permission="dealers.update">
              <Button size="sm" variant="secondary" onClick={() => onEdit(d)}>
                {t('action.edit')}
              </Button>
            </PermissionGate>
            {!d.verified && (
              <PermissionGate permission="dealers.update">
                <Button size="sm" onClick={() => handleVerify(d)}>
                  {t('action.verify')}
                </Button>
              </PermissionGate>
            )}
            {d.enabled && (
              <PermissionGate permission="dealers.update">
                <Button size="sm" variant="danger" onClick={() => handleDisable(d.id)}>
                  {t('action.block')}
                </Button>
              </PermissionGate>
            )}
            <PermissionGate permission="dealers.delete">
              <Button size="sm" variant="danger" onClick={() => handleDelete(d)}>
                {t('action.delete')}
              </Button>
            </PermissionGate>
          </div>
        )}
      />
    </div>
  );
}

function SalonReviewsTab() {
  const table = useServerTable(20);
  const toast = useToast();
  const { data: page, isLoading, isFetching } = useGetSalonReviewsQuery(table.queryParams);
  const [approve] = useApproveSalonReviewMutation();
  const [reject] = useRejectSalonReviewMutation();
  const [rejectTarget, setRejectTarget] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [loadingId, setLoadingId] = useState<number | null>(null);

  const columns = useMemo<DataTableColumn<AdminSalonReview>[]>(
    () => [
      {
        key: 'companyName',
        label: t('dealer.title'),
        render: (r) => (
          <div>
            <p className="font-medium">{r.companyName}</p>
            <p className="text-xs text-gray-400">{r.email}</p>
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
        key: 'pending',
        label: t('admin.verification.address'),
        render: (r) => r.pending?.address ?? r.published?.address ?? '—',
      },
      {
        key: 'taxId',
        label: t('admin.verification.taxId'),
        render: (r) => r.pending?.taxId ?? '—',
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
        labels={getTableLabels()}
        loading={isLoading || isFetching}
        emptyIcon="📋"
        storageKey="admin-salon-reviews"
        serverSide
        searchable={false}
        pagination={table.paginationProps(page)}
        rowKey="dealerId"
        actions={(r) => (
          <PermissionGate permission="dealers.update">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => { setRejectTarget(r.dealerId); setRejectReason(''); }}
                isLoading={loadingId === r.dealerId}
              >
                {t('action.reject')}
              </Button>
              <Button
                size="sm"
                onClick={() => handleApprove(r.dealerId)}
                isLoading={loadingId === r.dealerId}
              >
                {t('action.approve')}
              </Button>
            </div>
          </PermissionGate>
        )}
      />

      {rejectTarget !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <Card className="w-full max-w-md">
            <CardBody className="space-y-4">
              <h2 className="text-lg font-semibold">{t('admin.verification.rejectTitle')}</h2>
              <Input
                label={t('admin.mod.reject.reason')}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setRejectTarget(null)}>
                  {t('action.cancel')}
                </Button>
                <Button onClick={confirmReject} disabled={!rejectReason.trim()} isLoading={loadingId === rejectTarget}>
                  {t('action.reject')}
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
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
