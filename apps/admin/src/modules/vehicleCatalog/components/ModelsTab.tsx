import { useMemo, useState } from 'react';
import {
  useGetVehicleMakesQuery,
  useGetVehicleModelGroupsQuery,
  useGetVehicleModelsQuery,
  useCreateVehicleModelMutation,
  useUpdateVehicleModelMutation,
  useDeleteVehicleModelMutation,
  type VehicleModelPayload,
} from '@/services/endpoints/vehicleCatalog/vehicleCatalogApi';
import type { VehicleModelAdmin } from '@cars/types';
import { Button, Alert, Input, Select } from '@cars/ui/components';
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

function ModelFormModal({
  makeId,
  model,
  onClose,
}: {
  makeId: number;
  model?: VehicleModelAdmin;
  onClose: () => void;
}) {
  const { data: groupsPage } = useGetVehicleModelGroupsQuery({ makeId, size: 200 });
  const [createModel] = useCreateVehicleModelMutation();
  const [updateModel] = useUpdateVehicleModelMutation();
  const toast = useToast();
  const [form, setForm] = useState<VehicleModelPayload>(
    model
      ? { makeId, modelGroupId: model.modelGroupId, name: model.name }
      : { makeId, modelGroupId: null, name: '' },
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    setSaving(true);
    setError('');
    try {
      if (model) {
        await updateModel({ id: model.id, body: form }).unwrap();
        toast.success(t('toast.vehicleCatalog.updated'));
      } else {
        await createModel(form).unwrap();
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
    <Modal open onClose={onClose} title={model ? t('admin.vehicleCatalog.edit') : t('admin.vehicleCatalog.create')}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        <Input
          label={t('admin.vehicleCatalog.field.name')}
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          disabled={saving}
          autoFocus
          required
        />
        <Select
          label={t('admin.vehicleCatalog.field.modelGroup')}
          value={form.modelGroupId != null ? String(form.modelGroupId) : ''}
          onChange={(e) => setForm((p) => ({ ...p, modelGroupId: e.target.value ? Number(e.target.value) : null }))}
          disabled={saving}
          placeholder="—"
          options={(groupsPage?.content ?? []).map((g) => ({ value: String(g.id), label: g.name }))}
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

export function ModelsTab() {
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission('vehicle_catalog.create');
  const { data: makesPage } = useGetVehicleMakesQuery({ size: 500, sort: 'name,asc' });
  const [makeId, setMakeId] = useState<number | null>(null);
  const table = useServerTable(20);
  const { data: page, isLoading, isFetching } = useGetVehicleModelsQuery(
    makeId ? { makeId, ...table.queryParams } : ({} as never),
    { skip: !makeId, refetchOnMountOrArgChange: true },
  );
  const [deleteModel] = useDeleteVehicleModelMutation();
  const confirm = useConfirm();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<VehicleModelAdmin | null>(null);

  const columns = useMemo<DataTableColumn<VehicleModelAdmin>[]>(
    () => [
      { key: 'name', label: t('admin.vehicleCatalog.field.name'), sortable: true },
      {
        key: 'modelGroupName',
        label: t('admin.vehicleCatalog.field.modelGroup'),
        render: (m) => m.modelGroupName ?? '—',
      },
    ],
    [],
  );

  async function handleDelete(m: VehicleModelAdmin) {
    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.vehicleCatalog.deleteConfirm', { name: m.name }),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteModel(m.id).unwrap();
      toast.success(t('toast.vehicleCatalog.deleted'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div className="w-72">
          <Select
            label={t('admin.vehicleCatalog.field.make')}
            value={makeId != null ? String(makeId) : ''}
            onChange={(e) => {
              setMakeId(e.target.value ? Number(e.target.value) : null);
              table.setPage(0);
            }}
            placeholder={t('admin.vehicleCatalog.selectMake')}
            options={(makesPage?.content ?? []).map((m) => ({ value: String(m.id), label: m.name }))}
          />
        </div>
        {canCreate && makeId && (
          <Button onClick={() => setCreating(true)}>{t('admin.vehicleCatalog.create')}</Button>
        )}
      </div>
      {makeId && (
        <DataTable
          columns={columns}
          data={page?.content ?? []}
          labels={getTableLabels()}
          loading={isLoading || isFetching}
          storageKey="admin-vehicle-models"
          serverSide
          searchValue={table.search}
          onSearchChange={table.setSearch}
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
      )}
      {creating && makeId && <ModelFormModal makeId={makeId} onClose={() => setCreating(false)} />}
      {editing && <ModelFormModal makeId={editing.makeId} model={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
