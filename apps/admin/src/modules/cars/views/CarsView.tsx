import { useEffect, useMemo, useState } from 'react';
import {
  useGetCarsQuery,
  useBulkArchiveCarsMutation,
  useBulkDeleteCarsMutation,
  useDeleteCarMutation,
  useArchiveCarMutation,
} from '@/services/endpoints/cars/carsApi';
import type { AdminCar, CarStatus } from '@cars/types';
import { Badge, Button, FilterPills, type FilterOption } from '@cars/ui/components';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { EditIcon, EyeIcon, EyeOffIcon, TrashIcon } from '@cars/ui/icons';
import { useConfirm, useToast } from '@cars/ui/overlays';
import { formatPrice } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { BulkActionBar } from '@/shared/components/BulkActionBar';
import { PermissionGate } from '@/shared/components/PermissionGate';
import { IconAction } from '@/shared/components/IconAction';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { CarFormModal } from '@/modules/cars/components/CarFormModal';
import { CarDetailModal } from '@/modules/cars/components/CarDetailModal';
import { getApiErrorMessage } from '@/shared/utils/apiError';

const STATUS_OPTIONS: FilterOption<CarStatus | ''>[] = [
  { value: '', label: t('common.all') },
  { value: 'PENDING_REVIEW', label: t('status.pending') },
  { value: 'ACTIVE', label: t('status.active') },
  { value: 'REJECTED', label: t('status.rejected') },
  { value: 'SOLD', label: t('status.sold') },
  { value: 'ARCHIVED', label: t('status.archived') },
  { value: 'EXPIRED', label: t('status.expired') },
];

const STATUS_COLORS: Record<CarStatus, 'orange' | 'green' | 'red' | 'blue' | 'gray'> = {
  DRAFT: 'gray',
  PENDING_REVIEW: 'orange',
  ACTIVE: 'green',
  REJECTED: 'red',
  SOLD: 'blue',
  ARCHIVED: 'gray',
  EXPIRED: 'gray',
};

const STATUS_LABELS: Record<CarStatus, string> = {
  DRAFT: t('status.draft'),
  PENDING_REVIEW: t('status.pending'),
  ACTIVE: t('status.active'),
  REJECTED: t('status.rejected'),
  SOLD: t('status.sold'),
  ARCHIVED: t('status.archived'),
  EXPIRED: t('status.expired'),
};

function sellerLabel(car: AdminCar): string {
  if (car.dealerName) {
    return car.dealerVerified ? `${car.dealerName} ✓` : car.dealerName;
  }
  return car.ownerName || t('car.seller.private');
}

export function CarsView() {
  const { hasPermission } = usePermissions();
  const canUpdate = hasPermission('cars.update');
  const canDelete = hasPermission('cars.delete');
  const canSelect = canUpdate || canDelete;
  const [status, setStatus] = useState<CarStatus | ''>('');
  const [selected, setSelected] = useState<Array<string | number>>([]);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminCar | null>(null);
  const [viewingId, setViewingId] = useState<number | null>(null);
  const table = useServerTable(20);
  const { setPage } = table;
  const [bulkArchive, { isLoading: archiving }] = useBulkArchiveCarsMutation();
  const [bulkDelete, { isLoading: deleting }] = useBulkDeleteCarsMutation();
  const [archiveCar] = useArchiveCarMutation();
  const [deleteCar] = useDeleteCarMutation();
  const confirm = useConfirm();
  const toast = useToast();

  useEffect(() => {
    setPage(0);
  }, [status, setPage]);

  const {
    data: page,
    isLoading,
    isFetching,
  } = useGetCarsQuery(
    { ...table.queryParams, ...(status ? { status } : {}) },
    { refetchOnMountOrArgChange: true },
  );

  const columns = useMemo<DataTableColumn<AdminCar>[]>(
    () => [
      {
        key: 'make',
        label: t('car.make'),
        sortable: true,
        render: (car) => (
          <div className="flex items-center gap-3">
            {car.primaryImageUrl && (
              <img
                src={car.primaryImageUrl}
                alt=""
                className="h-10 w-14 shrink-0 rounded object-cover"
              />
            )}
            <div>
              <p className="font-medium text-gray-900">
                {car.make} {car.model} {car.year}
              </p>
              <p className="text-xs text-gray-400">{car.location ?? '—'}</p>
            </div>
          </div>
        ),
      },
      {
        key: 'price',
        label: t('car.price'),
        sortable: true,
        align: 'right',
        render: (car) => (
          <span className="font-medium">
            {formatPrice(car.price, car.priceCurrency ?? 'AZN')}
          </span>
        ),
      },
      {
        key: 'dealerName',
        label: t('car.seller'),
        sortable: true,
        render: (car) => (
          <div>
            <p className="text-sm text-gray-900">{sellerLabel(car)}</p>
            <p className="text-xs text-gray-400">
              {car.dealerId ? t('admin.cars.seller.salon') : t('admin.cars.seller.private')}
            </p>
          </div>
        ),
      },
      {
        key: 'status',
        label: t('car.status'),
        sortable: true,
        render: (car) => (
          <Badge variant={STATUS_COLORS[car.status]}>{STATUS_LABELS[car.status]}</Badge>
        ),
      },
      {
        key: 'viewCount',
        label: t('car.views'),
        sortable: true,
        align: 'right',
        render: (car) => <span className="text-gray-500">{car.viewCount}</span>,
      },
    ],
    [],
  );

  async function handleBulkArchive() {
    const ids = selected.map(Number);
    if (!ids.length) return;
    try {
      await bulkArchive(ids).unwrap();
      setSelected([]);
      toast.success(t('toast.cars.archived', { count: String(ids.length) }));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleBulkDelete() {
    const ids = selected.map(Number);
    if (!ids.length) return;
    const ok = await confirm({
      title: t('admin.cars.bulk.delete'),
      message: t('admin.cars.bulk.deleteConfirm', { count: String(ids.length) }),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await bulkDelete(ids).unwrap();
      setSelected([]);
      toast.success(t('toast.cars.deleted', { count: String(ids.length) }));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleDelete(car: AdminCar) {
    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.cars.deleteConfirm'),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteCar(car.id).unwrap();
      toast.success(t('toast.cars.deleted', { count: '1' }));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleArchive(car: AdminCar) {
    try {
      await archiveCar(car.id).unwrap();
      toast.success(t('toast.cars.archived', { count: '1' }));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.cars.title')}</h1>
        <PermissionGate permission="cars.create">
          <Button onClick={() => setCreating(true)}>{t('admin.cars.create')}</Button>
        </PermissionGate>
      </div>

      <FilterPills
        options={STATUS_OPTIONS}
        value={status}
        onChange={(v) => setStatus(v as CarStatus | '')}
      />

      <DataTable
        columns={columns}
        data={page?.content ?? []}
        labels={getTableLabels()}
        loading={isLoading || isFetching}
        emptyDescription={t('admin.cars.empty.desc')}
        emptyIcon="🚗"
        storageKey="admin-cars"
        selectable={canSelect}
        selectedKeys={selected}
        onSelectionChange={setSelected}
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
            <PermissionGate permission="cars.update">
              <IconAction title={t('action.edit')} onClick={() => setEditing(car)}>
                <EditIcon size={16} />
              </IconAction>
            </PermissionGate>
            <PermissionGate permission="cars.update">
              <IconAction title={t('admin.cars.bulk.archive')} onClick={() => handleArchive(car)}>
                <EyeOffIcon size={16} />
              </IconAction>
            </PermissionGate>
            <PermissionGate permission="cars.delete">
              <IconAction title={t('action.delete')} variant="danger" onClick={() => handleDelete(car)}>
                <TrashIcon size={16} />
              </IconAction>
            </PermissionGate>
          </div>
        )}
        toolbarExtra={
          canSelect ? (
            <BulkActionBar count={selected.length}>
              <PermissionGate permission="cars.update">
                <Button size="sm" variant="secondary" onClick={handleBulkArchive} isLoading={archiving}>
                  {t('admin.cars.bulk.archive')}
                </Button>
              </PermissionGate>
              <PermissionGate permission="cars.delete">
                <Button size="sm" variant="danger" onClick={handleBulkDelete} isLoading={deleting}>
                  {t('admin.cars.bulk.delete')}
                </Button>
              </PermissionGate>
            </BulkActionBar>
          ) : undefined
        }
      />

      {creating && <CarFormModal onClose={() => setCreating(false)} />}
      {editing && (
        <CarFormModal
          car={editing}
          onClose={() => setEditing(null)}
        />
      )}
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
    </div>
  );
}
