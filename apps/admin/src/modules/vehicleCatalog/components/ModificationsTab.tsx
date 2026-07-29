import { useMemo, useState } from 'react';
import {
  useGetVehicleMakesQuery,
  useGetVehicleModelsQuery,
  useGetVehicleGenerationsQuery,
  useGetVehicleModificationsQuery,
  useGetVehicleCategoriesQuery,
  useGetVehicleReferenceOptionsQuery,
  useCreateVehicleModificationMutation,
  useUpdateVehicleModificationMutation,
  useDeleteVehicleModificationMutation,
  type VehicleModificationPayload,
} from '@/services/endpoints/vehicleCatalog/vehicleCatalogApi';
import type { VehicleModificationAdmin } from '@cars/types';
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

function emptyForm(generationId: number): VehicleModificationPayload {
  return { generationId, categoryId: null, optionName: '' };
}

function ModificationFormModal({
  generationId,
  modification,
  onClose,
}: {
  generationId: number;
  modification?: VehicleModificationAdmin;
  onClose: () => void;
}) {
  const { data: categoriesPage } = useGetVehicleCategoriesQuery({ size: 200 });
  const { data: fuelTypesPage } = useGetVehicleReferenceOptionsQuery({ type: 'FUEL_TYPE', size: 200 });
  const { data: gearsPage } = useGetVehicleReferenceOptionsQuery({ type: 'GEAR', size: 200 });
  const { data: transmissionsPage } = useGetVehicleReferenceOptionsQuery({ type: 'TRANSMISSION', size: 200 });
  const [createModification] = useCreateVehicleModificationMutation();
  const [updateModification] = useUpdateVehicleModificationMutation();
  const toast = useToast();
  const [form, setForm] = useState<VehicleModificationPayload>(
    modification
      ? {
          generationId,
          categoryId: modification.categoryId,
          optionName: modification.optionName ?? '',
          fuelTypeOptionId: modification.fuelTypeOptionId,
          gearOptionId: modification.gearOptionId,
          transmissionOptionId: modification.transmissionOptionId,
          engineCapacityLiters: modification.engineCapacityLiters,
          engineVolumeCc: modification.engineVolumeCc,
          powerHp: modification.powerHp,
          seats: modification.seats,
          doors: modification.doors,
          photoUrl: modification.photoUrl ?? '',
          thumbnailUrl: modification.thumbnailUrl ?? '',
        }
      : emptyForm(generationId),
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    setSaving(true);
    setError('');
    try {
      if (modification) {
        await updateModification({ id: modification.id, body: form }).unwrap();
        toast.success(t('toast.vehicleCatalog.updated'));
      } else {
        await createModification(form).unwrap();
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
    <Modal
      open
      onClose={onClose}
      title={modification ? t('admin.vehicleCatalog.edit') : t('admin.vehicleCatalog.create')}
      className="max-w-xl"
    >
      <form noValidate onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        <Input
          label={t('admin.vehicleCatalog.field.optionName')}
          value={form.optionName ?? ''}
          onChange={(e) => setForm((p) => ({ ...p, optionName: e.target.value }))}
          disabled={saving}
          autoFocus
        />
        <Select
          label={t('admin.vehicleCatalog.field.category')}
          value={form.categoryId != null ? String(form.categoryId) : ''}
          onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value ? Number(e.target.value) : null }))}
          disabled={saving}
          placeholder="—"
          options={(categoriesPage?.content ?? []).map((c) => ({ value: String(c.id), label: c.name }))}
        />
        <div className="grid grid-cols-3 gap-4">
          <Select
            label={t('admin.vehicleCatalog.field.fuelType')}
            value={form.fuelTypeOptionId != null ? String(form.fuelTypeOptionId) : ''}
            onChange={(e) =>
              setForm((p) => ({ ...p, fuelTypeOptionId: e.target.value ? Number(e.target.value) : null }))
            }
            disabled={saving}
            placeholder="—"
            options={(fuelTypesPage?.content ?? []).map((o) => ({ value: String(o.id), label: o.name }))}
          />
          <Select
            label={t('admin.vehicleCatalog.field.gear')}
            value={form.gearOptionId != null ? String(form.gearOptionId) : ''}
            onChange={(e) => setForm((p) => ({ ...p, gearOptionId: e.target.value ? Number(e.target.value) : null }))}
            disabled={saving}
            placeholder="—"
            options={(gearsPage?.content ?? []).map((o) => ({ value: String(o.id), label: o.name }))}
          />
          <Select
            label={t('admin.vehicleCatalog.field.transmission')}
            value={form.transmissionOptionId != null ? String(form.transmissionOptionId) : ''}
            onChange={(e) =>
              setForm((p) => ({ ...p, transmissionOptionId: e.target.value ? Number(e.target.value) : null }))
            }
            disabled={saving}
            placeholder="—"
            options={(transmissionsPage?.content ?? []).map((o) => ({ value: String(o.id), label: o.name }))}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input
            type="number"
            step="0.1"
            label={t('admin.vehicleCatalog.field.engineCapacityLiters')}
            value={form.engineCapacityLiters ?? ''}
            onChange={(e) =>
              setForm((p) => ({ ...p, engineCapacityLiters: e.target.value ? Number(e.target.value) : null }))
            }
            disabled={saving}
          />
          <Input
            type="number"
            label={t('admin.vehicleCatalog.field.engineVolumeCc')}
            value={form.engineVolumeCc ?? ''}
            onChange={(e) => setForm((p) => ({ ...p, engineVolumeCc: e.target.value ? Number(e.target.value) : null }))}
            disabled={saving}
          />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <Input
            type="number"
            label={t('admin.vehicleCatalog.field.powerHp')}
            value={form.powerHp ?? ''}
            onChange={(e) => setForm((p) => ({ ...p, powerHp: e.target.value ? Number(e.target.value) : null }))}
            disabled={saving}
          />
          <Input
            type="number"
            label={t('admin.vehicleCatalog.field.seats')}
            value={form.seats ?? ''}
            onChange={(e) => setForm((p) => ({ ...p, seats: e.target.value ? Number(e.target.value) : null }))}
            disabled={saving}
          />
          <Input
            type="number"
            label={t('admin.vehicleCatalog.field.doors')}
            value={form.doors ?? ''}
            onChange={(e) => setForm((p) => ({ ...p, doors: e.target.value ? Number(e.target.value) : null }))}
            disabled={saving}
          />
        </div>
        <Input
          label={t('admin.vehicleCatalog.field.photoUrl')}
          value={form.photoUrl ?? ''}
          onChange={(e) => setForm((p) => ({ ...p, photoUrl: e.target.value }))}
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

export function ModificationsTab() {
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission('vehicle_catalog.create');
  const { data: makesPage } = useGetVehicleMakesQuery({ size: 500, sort: 'name,asc' });
  const [makeId, setMakeId] = useState<number | null>(null);
  const { data: modelsPage } = useGetVehicleModelsQuery(
    makeId ? { makeId, size: 500 } : ({} as never),
    { skip: !makeId },
  );
  const [modelId, setModelId] = useState<number | null>(null);
  const { data: generationsPage } = useGetVehicleGenerationsQuery(
    modelId ? { modelId, size: 500 } : ({} as never),
    { skip: !modelId },
  );
  const [generationId, setGenerationId] = useState<number | null>(null);
  const table = useServerTable(20);
  const { data: page, isLoading, isFetching } = useGetVehicleModificationsQuery(
    generationId ? { generationId, ...table.queryParams } : ({} as never),
    { skip: !generationId, refetchOnMountOrArgChange: true },
  );
  const [deleteModification] = useDeleteVehicleModificationMutation();
  const confirm = useConfirm();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<VehicleModificationAdmin | null>(null);

  const columns = useMemo<DataTableColumn<VehicleModificationAdmin>[]>(
    () => [
      { key: 'categoryName', label: t('admin.vehicleCatalog.field.category'), render: (m) => m.categoryName ?? '—' },
      { key: 'fuelTypeName', label: t('admin.vehicleCatalog.field.fuelType'), render: (m) => m.fuelTypeName ?? '—' },
      {
        key: 'transmissionName',
        label: t('admin.vehicleCatalog.field.transmission'),
        render: (m) => m.transmissionName ?? '—',
      },
      {
        key: 'engineCapacityLiters',
        label: t('admin.vehicleCatalog.field.engineCapacityLiters'),
        render: (m) => (m.engineCapacityLiters != null ? String(m.engineCapacityLiters) : '—'),
      },
      { key: 'powerHp', label: t('admin.vehicleCatalog.field.powerHp'), render: (m) => m.powerHp ?? '—' },
    ],
    [],
  );

  async function handleDelete(m: VehicleModificationAdmin) {
    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.vehicleCatalog.deleteConfirm', { name: m.optionName || String(m.id) }),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteModification(m.id).unwrap();
      toast.success(t('toast.vehicleCatalog.deleted'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap gap-4">
          <div className="w-56">
            <Select
              label={t('admin.vehicleCatalog.field.make')}
              value={makeId != null ? String(makeId) : ''}
              onChange={(e) => {
                setMakeId(e.target.value ? Number(e.target.value) : null);
                setModelId(null);
                setGenerationId(null);
                table.setPage(0);
              }}
              placeholder={t('admin.vehicleCatalog.selectMake')}
              options={(makesPage?.content ?? []).map((m) => ({ value: String(m.id), label: m.name }))}
            />
          </div>
          <div className="w-56">
            <Select
              label={t('admin.vehicleCatalog.field.model')}
              value={modelId != null ? String(modelId) : ''}
              onChange={(e) => {
                setModelId(e.target.value ? Number(e.target.value) : null);
                setGenerationId(null);
                table.setPage(0);
              }}
              placeholder={t('admin.vehicleCatalog.selectModel')}
              disabled={!makeId}
              options={(modelsPage?.content ?? []).map((m) => ({ value: String(m.id), label: m.name }))}
            />
          </div>
          <div className="w-56">
            <Select
              label={t('admin.vehicleCatalog.field.generation')}
              value={generationId != null ? String(generationId) : ''}
              onChange={(e) => {
                setGenerationId(e.target.value ? Number(e.target.value) : null);
                table.setPage(0);
              }}
              placeholder={t('admin.vehicleCatalog.selectGeneration')}
              disabled={!modelId}
              options={(generationsPage?.content ?? []).map((g) => ({
                value: String(g.id),
                label: `${g.name ?? ''} ${g.yearsLabel ?? ''}`.trim() || String(g.id),
              }))}
            />
          </div>
        </div>
        {canCreate && generationId && (
          <Button onClick={() => setCreating(true)}>{t('admin.vehicleCatalog.create')}</Button>
        )}
      </div>
      {generationId && (
        <DataTable
          columns={columns}
          data={page?.content ?? []}
          labels={getTableLabels()}
          loading={isLoading || isFetching}
          storageKey="admin-vehicle-modifications"
          serverSide
          searchable={false}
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
      {creating && generationId && (
        <ModificationFormModal generationId={generationId} onClose={() => setCreating(false)} />
      )}
      {editing && (
        <ModificationFormModal
          generationId={editing.generationId}
          modification={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
