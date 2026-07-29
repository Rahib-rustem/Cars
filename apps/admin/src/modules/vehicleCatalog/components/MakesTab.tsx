import { useMemo, useState } from 'react';
import {
  useGetVehicleMakesQuery,
  useCreateVehicleMakeMutation,
  useUpdateVehicleMakeMutation,
  useDeleteVehicleMakeMutation,
  type VehicleMakePayload,
} from '@/services/endpoints/vehicleCatalog/vehicleCatalogApi';
import type { VehicleMakeAdmin } from '@cars/types';
import { Button, Alert, Input } from '@cars/ui/components';
import { Checkbox } from '@cars/ui/data-table';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { Modal, useConfirm, useToast } from '@cars/ui/overlays';
import { EditIcon, TrashIcon } from '@cars/ui/icons';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { PermissionGate } from '@/shared/components/PermissionGate';
import { IconAction } from '@/shared/components/IconAction';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { getApiErrorMessage } from '@/shared/utils/apiError';

const EMPTY_FORM: VehicleMakePayload = { name: '', slug: '', logoUrl: '', adCount: 0, popular: false, sortOrder: 0 };

function MakeFormModal({ make, onClose }: { make?: VehicleMakeAdmin; onClose: () => void }) {
  const [createMake] = useCreateVehicleMakeMutation();
  const [updateMake] = useUpdateVehicleMakeMutation();
  const toast = useToast();
  const [form, setForm] = useState<VehicleMakePayload>(
    make
      ? {
          name: make.name,
          slug: make.slug ?? '',
          logoUrl: make.logoUrl ?? '',
          adCount: make.adCount,
          popular: make.popular,
          sortOrder: make.sortOrder,
        }
      : EMPTY_FORM,
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    setSaving(true);
    setError('');
    try {
      if (make) {
        await updateMake({ id: make.id, body: form }).unwrap();
        toast.success(t('toast.vehicleCatalog.updated'));
      } else {
        await createMake(form).unwrap();
        toast.success(t('toast.vehicleCatalog.created'));
      }
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={make ? t('admin.vehicleCatalog.edit') : t('admin.vehicleCatalog.create')}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
        className="space-y-4"
      >
        {error && <Alert variant="error">{error}</Alert>}
        <Input
          label={t('admin.vehicleCatalog.field.name')}
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          disabled={saving}
          autoFocus
          required
        />
        <Input
          label={t('admin.vehicleCatalog.field.slug')}
          value={form.slug ?? ''}
          onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
          disabled={saving}
        />
        <Input
          label={t('admin.vehicleCatalog.field.logoUrl')}
          value={form.logoUrl ?? ''}
          onChange={(e) => setForm((p) => ({ ...p, logoUrl: e.target.value }))}
          disabled={saving}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            type="number"
            label={t('admin.vehicleCatalog.field.adCount')}
            value={form.adCount ?? 0}
            onChange={(e) => setForm((p) => ({ ...p, adCount: Number(e.target.value) }))}
            disabled={saving}
          />
          <Input
            type="number"
            label={t('admin.vehicleCatalog.field.sortOrder')}
            value={form.sortOrder ?? 0}
            onChange={(e) => setForm((p) => ({ ...p, sortOrder: Number(e.target.value) }))}
            disabled={saving}
          />
        </div>
        <Checkbox
          label={t('admin.vehicleCatalog.field.popular')}
          checked={!!form.popular}
          onChange={(e) => setForm((p) => ({ ...p, popular: e.target.checked }))}
          disabled={saving}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            {t('action.cancel')}
          </Button>
          <Button type="submit" isLoading={saving}>
            {t('common.save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function MakesTab() {
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission('vehicle_catalog.create');
  const table = useServerTable(20);
  const { data: page, isLoading, isFetching } = useGetVehicleMakesQuery(table.queryParams, {
    refetchOnMountOrArgChange: true,
  });
  const [deleteMake] = useDeleteVehicleMakeMutation();
  const confirm = useConfirm();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<VehicleMakeAdmin | null>(null);

  const columns = useMemo<DataTableColumn<VehicleMakeAdmin>[]>(
    () => [
      {
        key: 'name',
        label: t('admin.vehicleCatalog.field.name'),
        sortable: true,
        render: (m) => (
          <div className="flex items-center gap-2">
            {m.logoUrl && <img src={m.logoUrl} alt="" className="h-6 w-6 object-contain" />}
            <span className="font-medium text-gray-900">{m.name}</span>
          </div>
        ),
      },
      { key: 'adCount', label: t('admin.vehicleCatalog.field.adCount'), sortable: true },
      {
        key: 'popular',
        label: t('admin.vehicleCatalog.field.popular'),
        render: (m) => (m.popular ? '✓' : '—'),
      },
      { key: 'sortOrder', label: t('admin.vehicleCatalog.field.sortOrder'), sortable: true },
    ],
    [],
  );

  async function handleDelete(m: VehicleMakeAdmin) {
    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.vehicleCatalog.deleteConfirm', { name: m.name }),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteMake(m.id).unwrap();
      toast.success(t('toast.vehicleCatalog.deleted'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        {canCreate && <Button onClick={() => setCreating(true)}>{t('admin.vehicleCatalog.create')}</Button>}
      </div>
      <DataTable
        columns={columns}
        data={page?.content ?? []}
        labels={getTableLabels()}
        loading={isLoading || isFetching}
        storageKey="admin-vehicle-makes"
        serverSide
        searchValue={table.search}
        onSearchChange={table.setSearch}
        sort={table.sort}
        onSortChange={table.setSort}
        pagination={table.paginationProps(page)}
        rowKey="id"
        actions={(m) => (
          <div className="flex flex-nowrap items-center gap-1">
            <PermissionGate permission="vehicle_catalog.update">
              <IconAction title={t('action.edit')} onClick={() => setEditing(m)}>
                <EditIcon size={16} />
              </IconAction>
            </PermissionGate>
            <PermissionGate permission="vehicle_catalog.delete">
              <IconAction title={t('action.delete')} variant="danger" onClick={() => handleDelete(m)}>
                <TrashIcon size={16} />
              </IconAction>
            </PermissionGate>
          </div>
        )}
      />
      {creating && <MakeFormModal onClose={() => setCreating(false)} />}
      {editing && <MakeFormModal make={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
