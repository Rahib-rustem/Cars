import { useMemo, useState } from 'react';
import {
  useGetVehicleMakesQuery,
  useGetVehicleModelsQuery,
  useGetVehicleGenerationsQuery,
  useCreateVehicleGenerationMutation,
  useUpdateVehicleGenerationMutation,
  useDeleteVehicleGenerationMutation,
  type VehicleGenerationPayload,
} from '@/services/endpoints/vehicleCatalog/vehicleCatalogApi';
import type { VehicleGenerationAdmin } from '@cars/types';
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

function emptyForm(modelId: number): VehicleGenerationPayload {
  return { modelId, name: '', yearsLabel: '', yearFrom: null, yearTo: null, photoUrl: '', thumbnailUrl: '' };
}

function GenerationFormModal({
  modelId,
  generation,
  onClose,
}: {
  modelId: number;
  generation?: VehicleGenerationAdmin;
  onClose: () => void;
}) {
  const [createGeneration] = useCreateVehicleGenerationMutation();
  const [updateGeneration] = useUpdateVehicleGenerationMutation();
  const toast = useToast();
  const [form, setForm] = useState<VehicleGenerationPayload>(
    generation
      ? {
          modelId,
          name: generation.name ?? '',
          yearsLabel: generation.yearsLabel ?? '',
          yearFrom: generation.yearFrom,
          yearTo: generation.yearTo,
          photoUrl: generation.photoUrl ?? '',
          thumbnailUrl: generation.thumbnailUrl ?? '',
        }
      : emptyForm(modelId),
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    setSaving(true);
    setError('');
    try {
      if (generation) {
        await updateGeneration({ id: generation.id, body: form }).unwrap();
        toast.success(t('toast.vehicleCatalog.updated'));
      } else {
        await createGeneration(form).unwrap();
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
    <Modal open onClose={onClose} title={generation ? t('admin.vehicleCatalog.edit') : t('admin.vehicleCatalog.create')}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        <Input
          label={t('admin.vehicleCatalog.field.name')}
          value={form.name ?? ''}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          disabled={saving}
          autoFocus
        />
        <Input
          label={t('admin.vehicleCatalog.field.yearsLabel')}
          value={form.yearsLabel ?? ''}
          onChange={(e) => setForm((p) => ({ ...p, yearsLabel: e.target.value }))}
          disabled={saving}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            type="number"
            label={t('admin.vehicleCatalog.field.yearFrom')}
            value={form.yearFrom ?? ''}
            onChange={(e) => setForm((p) => ({ ...p, yearFrom: e.target.value ? Number(e.target.value) : null }))}
            disabled={saving}
          />
          <Input
            type="number"
            label={t('admin.vehicleCatalog.field.yearTo')}
            value={form.yearTo ?? ''}
            onChange={(e) => setForm((p) => ({ ...p, yearTo: e.target.value ? Number(e.target.value) : null }))}
            disabled={saving}
          />
        </div>
        <Input
          label={t('admin.vehicleCatalog.field.photoUrl')}
          value={form.photoUrl ?? ''}
          onChange={(e) => setForm((p) => ({ ...p, photoUrl: e.target.value }))}
          disabled={saving}
        />
        <Input
          label={t('admin.vehicleCatalog.field.thumbnailUrl')}
          value={form.thumbnailUrl ?? ''}
          onChange={(e) => setForm((p) => ({ ...p, thumbnailUrl: e.target.value }))}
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

export function GenerationsTab() {
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission('vehicle_catalog.create');
  const { data: makesPage } = useGetVehicleMakesQuery({ size: 500, sort: 'name,asc' });
  const [makeId, setMakeId] = useState<number | null>(null);
  const { data: modelsPage } = useGetVehicleModelsQuery(
    makeId ? { makeId, size: 500 } : ({} as never),
    { skip: !makeId },
  );
  const [modelId, setModelId] = useState<number | null>(null);
  const table = useServerTable(20);
  const { data: page, isLoading, isFetching } = useGetVehicleGenerationsQuery(
    modelId ? { modelId, ...table.queryParams } : ({} as never),
    { skip: !modelId, refetchOnMountOrArgChange: true },
  );
  const [deleteGeneration] = useDeleteVehicleGenerationMutation();
  const confirm = useConfirm();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<VehicleGenerationAdmin | null>(null);

  const columns = useMemo<DataTableColumn<VehicleGenerationAdmin>[]>(
    () => [
      { key: 'name', label: t('admin.vehicleCatalog.field.name'), render: (g) => g.name ?? '—' },
      { key: 'yearsLabel', label: t('admin.vehicleCatalog.field.yearsLabel'), render: (g) => g.yearsLabel ?? '—' },
      { key: 'yearFrom', label: t('admin.vehicleCatalog.field.yearFrom'), sortable: true },
      { key: 'yearTo', label: t('admin.vehicleCatalog.field.yearTo'), sortable: true },
    ],
    [],
  );

  async function handleDelete(g: VehicleGenerationAdmin) {
    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.vehicleCatalog.deleteConfirm', { name: g.name ?? g.yearsLabel ?? String(g.id) }),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteGeneration(g.id).unwrap();
      toast.success(t('toast.vehicleCatalog.deleted'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div className="flex gap-4">
          <div className="w-64">
            <Select
              label={t('admin.vehicleCatalog.field.make')}
              value={makeId != null ? String(makeId) : ''}
              onChange={(e) => {
                setMakeId(e.target.value ? Number(e.target.value) : null);
                setModelId(null);
                table.setPage(0);
              }}
              placeholder={t('admin.vehicleCatalog.selectMake')}
              options={(makesPage?.content ?? []).map((m) => ({ value: String(m.id), label: m.name }))}
            />
          </div>
          <div className="w-64">
            <Select
              label={t('admin.vehicleCatalog.field.model')}
              value={modelId != null ? String(modelId) : ''}
              onChange={(e) => {
                setModelId(e.target.value ? Number(e.target.value) : null);
                table.setPage(0);
              }}
              placeholder={t('admin.vehicleCatalog.selectModel')}
              disabled={!makeId}
              options={(modelsPage?.content ?? []).map((m) => ({ value: String(m.id), label: m.name }))}
            />
          </div>
        </div>
        {canCreate && modelId && (
          <Button onClick={() => setCreating(true)}>{t('admin.vehicleCatalog.create')}</Button>
        )}
      </div>
      {modelId && (
        <DataTable
          columns={columns}
          data={page?.content ?? []}
          labels={getTableLabels()}
          loading={isLoading || isFetching}
          storageKey="admin-vehicle-generations"
          serverSide
          searchable={false}
          sort={table.sort}
          onSortChange={table.setSort}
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
      {creating && modelId && <GenerationFormModal modelId={modelId} onClose={() => setCreating(false)} />}
      {editing && <GenerationFormModal modelId={editing.modelId} generation={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
