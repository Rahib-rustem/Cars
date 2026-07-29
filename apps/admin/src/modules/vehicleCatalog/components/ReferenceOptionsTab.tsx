import { useMemo, useState } from 'react';
import {
  useGetVehicleReferenceOptionsQuery,
  useCreateVehicleReferenceOptionMutation,
  useUpdateVehicleReferenceOptionMutation,
  useDeleteVehicleReferenceOptionMutation,
  type VehicleReferenceOptionPayload,
} from '@/services/endpoints/vehicleCatalog/vehicleCatalogApi';
import type { VehicleReferenceOptionAdmin, VehicleReferenceOptionType } from '@cars/types';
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

const OPTION_TYPES: VehicleReferenceOptionType[] = [
  'TRANSMISSION',
  'GEAR',
  'MARKET',
  'EXTRA',
  'SEAT_OPTION',
  'FUEL_TYPE',
  'COLOR',
];

function emptyForm(optionType: VehicleReferenceOptionType): VehicleReferenceOptionPayload {
  return { optionType, name: '', hex: '', dependentFields: [], sortOrder: 0 };
}

function OptionFormModal({
  optionType,
  option,
  onClose,
}: {
  optionType: VehicleReferenceOptionType;
  option?: VehicleReferenceOptionAdmin;
  onClose: () => void;
}) {
  const [createOption] = useCreateVehicleReferenceOptionMutation();
  const [updateOption] = useUpdateVehicleReferenceOptionMutation();
  const toast = useToast();
  const [form, setForm] = useState<VehicleReferenceOptionPayload>(
    option
      ? {
          optionType: option.optionType,
          name: option.name,
          hex: option.hex ?? '',
          dependentFields: option.dependentFields,
          sortOrder: option.sortOrder,
        }
      : emptyForm(optionType),
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const isColor = form.optionType === 'COLOR';
  const isFuelType = form.optionType === 'FUEL_TYPE';

  async function handleSubmit() {
    setSaving(true);
    setError('');
    try {
      if (option) {
        await updateOption({ id: option.id, body: form }).unwrap();
        toast.success(t('toast.vehicleCatalog.updated'));
      } else {
        await createOption(form).unwrap();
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
    <Modal open onClose={onClose} title={option ? t('admin.vehicleCatalog.edit') : t('admin.vehicleCatalog.create')}>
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
        {isColor && (
          <Input
            label={t('admin.vehicleCatalog.field.hex')}
            value={form.hex ?? ''}
            onChange={(e) => setForm((p) => ({ ...p, hex: e.target.value }))}
            disabled={saving}
            placeholder="#FFFFFF"
          />
        )}
        {isFuelType && (
          <Input
            label={t('admin.vehicleCatalog.field.dependentFields')}
            value={(form.dependentFields ?? []).join(', ')}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                dependentFields: e.target.value
                  .split(',')
                  .map((v) => v.trim())
                  .filter(Boolean),
              }))
            }
            disabled={saving}
            placeholder="engine_volume, battery_capacity"
          />
        )}
        <Input
          type="number"
          label={t('admin.vehicleCatalog.field.sortOrder')}
          value={form.sortOrder ?? 0}
          onChange={(e) => setForm((p) => ({ ...p, sortOrder: Number(e.target.value) }))}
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

export function ReferenceOptionsTab() {
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission('vehicle_catalog.create');
  const [optionType, setOptionType] = useState<VehicleReferenceOptionType>('TRANSMISSION');
  const table = useServerTable(20);
  const { data: page, isLoading, isFetching } = useGetVehicleReferenceOptionsQuery(
    { type: optionType, ...table.queryParams },
    { refetchOnMountOrArgChange: true },
  );
  const [deleteOption] = useDeleteVehicleReferenceOptionMutation();
  const confirm = useConfirm();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<VehicleReferenceOptionAdmin | null>(null);

  const columns = useMemo<DataTableColumn<VehicleReferenceOptionAdmin>[]>(
    () => [
      {
        key: 'name',
        label: t('admin.vehicleCatalog.field.name'),
        sortable: true,
        render: (o) => (
          <div className="flex items-center gap-2">
            {o.hex && (
              <span
                className="h-4 w-4 rounded-full border border-gray-200"
                style={{ backgroundColor: o.hex }}
              />
            )}
            <span className="font-medium text-gray-900">{o.name}</span>
          </div>
        ),
      },
      { key: 'sortOrder', label: t('admin.vehicleCatalog.field.sortOrder'), sortable: true },
    ],
    [],
  );

  async function handleDelete(o: VehicleReferenceOptionAdmin) {
    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.vehicleCatalog.deleteConfirm', { name: o.name }),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteOption(o.id).unwrap();
      toast.success(t('toast.vehicleCatalog.deleted'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div className="w-64">
          <Select
            label={t('admin.vehicleCatalog.field.optionType')}
            value={optionType}
            onChange={(e) => {
              setOptionType(e.target.value as VehicleReferenceOptionType);
              table.setPage(0);
            }}
            options={OPTION_TYPES.map((type) => ({
              value: type,
              label: t(`admin.vehicleCatalog.optionType.${type}`),
            }))}
          />
        </div>
        {canCreate && <Button onClick={() => setCreating(true)}>{t('admin.vehicleCatalog.create')}</Button>}
      </div>
      <DataTable
        columns={columns}
        data={page?.content ?? []}
        labels={getTableLabels()}
        loading={isLoading || isFetching}
        storageKey="admin-vehicle-reference-options"
        serverSide
        searchValue={table.search}
        onSearchChange={table.setSearch}
        pagination={table.paginationProps(page)}
        rowKey="id"
        actions={(o) => (
          <div className="flex flex-nowrap items-center gap-1">
            <PermissionGate permission="vehicle_catalog.update">
              <IconAction title={t('action.edit')} onClick={() => setEditing(o)}>
                <EditIcon size={16} />
              </IconAction>
            </PermissionGate>
            <PermissionGate permission="vehicle_catalog.delete">
              <IconAction title={t('action.delete')} variant="danger" onClick={() => handleDelete(o)}>
                <TrashIcon size={16} />
              </IconAction>
            </PermissionGate>
          </div>
        )}
      />
      {creating && <OptionFormModal optionType={optionType} onClose={() => setCreating(false)} />}
      {editing && <OptionFormModal optionType={editing.optionType} option={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
