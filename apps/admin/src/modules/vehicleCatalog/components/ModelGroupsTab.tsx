import { useMemo, useState } from 'react';
import {
  useGetVehicleMakesQuery,
  useGetVehicleModelGroupsQuery,
  useCreateVehicleModelGroupMutation,
  useUpdateVehicleModelGroupMutation,
  useDeleteVehicleModelGroupMutation,
  type VehicleModelGroupPayload,
} from '@/services/endpoints/vehicleCatalog/vehicleCatalogApi';
import type { VehicleModelGroupAdmin } from '@cars/types';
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

function GroupFormModal({
  makeId,
  group,
  onClose,
}: {
  makeId: number;
  group?: VehicleModelGroupAdmin;
  onClose: () => void;
}) {
  const [createGroup] = useCreateVehicleModelGroupMutation();
  const [updateGroup] = useUpdateVehicleModelGroupMutation();
  const toast = useToast();
  const [form, setForm] = useState<VehicleModelGroupPayload>({ makeId, name: group?.name ?? '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    setSaving(true);
    setError('');
    try {
      if (group) {
        await updateGroup({ id: group.id, body: form }).unwrap();
        toast.success(t('toast.vehicleCatalog.updated'));
      } else {
        await createGroup(form).unwrap();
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
    <Modal open onClose={onClose} title={group ? t('admin.vehicleCatalog.edit') : t('admin.vehicleCatalog.create')}>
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

export function ModelGroupsTab() {
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission('vehicle_catalog.create');
  const { data: makesPage } = useGetVehicleMakesQuery({ size: 500, sort: 'name,asc' });
  const [makeId, setMakeId] = useState<number | null>(null);
  const table = useServerTable(20);
  const { data: page, isLoading, isFetching } = useGetVehicleModelGroupsQuery(
    makeId ? { makeId, page: table.page, size: table.pageSize } : ({} as never),
    { skip: !makeId, refetchOnMountOrArgChange: true },
  );
  const [deleteGroup] = useDeleteVehicleModelGroupMutation();
  const confirm = useConfirm();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<VehicleModelGroupAdmin | null>(null);

  const columns = useMemo<DataTableColumn<VehicleModelGroupAdmin>[]>(
    () => [{ key: 'name', label: t('admin.vehicleCatalog.field.name') }],
    [],
  );

  async function handleDelete(g: VehicleModelGroupAdmin) {
    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.vehicleCatalog.deleteConfirm', { name: g.name }),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteGroup(g.id).unwrap();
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
          storageKey="admin-vehicle-model-groups"
          serverSide
          searchable={false}
          pagination={table.paginationProps(page)}
          rowKey="id"
          actions={(g) => (
            <div className="flex flex-nowrap items-center gap-1">
              <PermissionGate permission="vehicle_catalog.update">
                <IconAction title={t('action.edit')} onClick={() => setEditing(g)}>
                  <EditIcon size={16} />
                </IconAction>
              </PermissionGate>
              <PermissionGate permission="vehicle_catalog.delete">
                <IconAction title={t('action.delete')} variant="danger" onClick={() => handleDelete(g)}>
                  <TrashIcon size={16} />
                </IconAction>
              </PermissionGate>
            </div>
          )}
        />
      )}
      {creating && makeId && <GroupFormModal makeId={makeId} onClose={() => setCreating(false)} />}
      {editing && <GroupFormModal makeId={editing.makeId} group={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
