import { useMemo, useState } from 'react';
import {
  useGetRolesQuery,
  useGetPermissionsQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useCreatePermissionsBatchMutation,
  useDeleteRoleMutation,
} from '@/services/endpoints/roles/rolesApi';
import type { AdminRoleDto } from '@cars/types';
import { Button, Input, Card, CardBody, FormPageSkeleton, Alert, Select } from '@cars/ui/components';
import { PermissionPicker } from '@/shared/components/PermissionPicker';
import { Modal, useConfirm, useToast } from '@cars/ui/overlays';
import { EditIcon, TrashIcon } from '@cars/ui/icons';
import { t } from '@/shared/utils/t';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import {
  getAllSystemPermissions,
  groupPermissionsByModule,
  groupRolePermissionsByModule,
  formatModulePermissionLabels,
  countDisplayablePermissions,
  sortModulesForDisplay,
  preparePermissionsForSave,
} from '@/shared/utils/systemPermissions';
import { translatePermissionModule } from '@/shared/utils/translatePermission';

const SUPER_ADMIN_ROLE_ID = 1;

interface RoleForm {
  name: string;
  description: string;
  permissionIds: Array<number | string>;
}

const EMPTY_FORM: RoleForm = { name: '', description: '', permissionIds: [] };

export function RolesView() {
  const { data: roles, isLoading, refetch: refetchRoles } = useGetRolesQuery();
  const { data: dbPermissions, refetch: refetchPermissions } = useGetPermissionsQuery();
  const [createRole] = useCreateRoleMutation();
  const [updateRole] = useUpdateRoleMutation();
  const [createPermissionsBatch] = useCreatePermissionsBatchMutation();
  const [deleteRole] = useDeleteRoleMutation();
  const confirm = useConfirm();
  const toast = useToast();

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminRoleDto | null>(null);
  const [form, setForm] = useState<RoleForm>(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [reassignTarget, setReassignTarget] = useState<AdminRoleDto | null>(null);
  const [reassignRoleId, setReassignRoleId] = useState('');
  const [deleting, setDeleting] = useState(false);

  const reassignRoleOptions = useMemo(
    () =>
      (roles ?? [])
        .filter((r) => r.id !== SUPER_ADMIN_ROLE_ID && r.id !== reassignTarget?.id)
        .map((r) => ({ value: String(r.id), label: r.name })),
    [roles, reassignTarget],
  );

  const systemPermissions = useMemo(
    () => getAllSystemPermissions(Array.isArray(dbPermissions) ? dbPermissions : []),
    [dbPermissions],
  );

  const groupedPermissions = useMemo(
    () => groupPermissionsByModule(systemPermissions),
    [systemPermissions],
  );

  function openCreate() {
    setCreating(true);
    setEditing(null);
    setForm(EMPTY_FORM);
    setError('');
  }

  function openEdit(role: AdminRoleDto) {
    if (role.id === SUPER_ADMIN_ROLE_ID) return;
    setEditing(role);
    setCreating(false);
    const permissionIds = role.permissions.map((p) => {
      const sys = systemPermissions.find((sp) => sp.key === p.key);
      return sys?.id ?? p.id;
    });
    setForm({
      name: role.name,
      description: role.description ?? '',
      permissionIds,
    });
    setError('');
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
    setError('');
  }

  function togglePermission(id: number | string) {
    setForm((prev) => {
      const ids = prev.permissionIds;
      const exists = ids.some((x) => String(x) === String(id));
      return {
        ...prev,
        permissionIds: exists ? ids.filter((x) => String(x) !== String(id)) : [...ids, id],
      };
    });
  }

  function toggleModule(module: string) {
    const modulePerms = groupedPermissions[module] ?? [];
    const moduleIds = modulePerms.map((p) => p.id);
    setForm((prev) => {
      const allSelected = moduleIds.every((id) =>
        prev.permissionIds.some((x) => String(x) === String(id)),
      );
      if (allSelected) {
        return {
          ...prev,
          permissionIds: prev.permissionIds.filter(
            (id) => !moduleIds.some((mid) => String(mid) === String(id)),
          ),
        };
      }
      const merged = [...prev.permissionIds];
      moduleIds.forEach((id) => {
        if (!merged.some((x) => String(x) === String(id))) merged.push(id);
      });
      return { ...prev, permissionIds: merged };
    });
  }

  async function buildRolePayload() {
    const { permissionIds, permissionKeys } = preparePermissionsForSave(
      form.permissionIds,
      systemPermissions,
    );
    if (permissionKeys.length === 0) {
      return null;
    }

    const missingKeys = permissionKeys.filter(
      (key) => !systemPermissions.find((p) => p.key === key)?.existsInDb,
    );
    if (missingKeys.length > 0) {
      await createPermissionsBatch(missingKeys).unwrap();
      await refetchPermissions();
    }

    return {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      permissionIds: permissionIds.length > 0 ? permissionIds : undefined,
      permissions: permissionKeys,
    };
  }

  async function handleSave() {
    if (!form.name.trim()) {
      setError(t('admin.roles.nameRequired'));
      return;
    }
    if (form.permissionIds.length === 0) {
      setError(t('admin.roles.permissionsRequired'));
      return;
    }

    setSaving(true);
    setError('');
    try {
      const body = await buildRolePayload();
      if (!body) {
        setError(t('admin.roles.permissionsRequired'));
        return;
      }

      if (editing) {
        await updateRole({ id: editing.id, body }).unwrap();
        toast.success(t('toast.roles.updated'));
      } else {
        await createRole(body).unwrap();
        toast.success(t('toast.roles.created'));
      }
      closeForm();
      refetchRoles();
    } catch (err) {
      setError(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setSaving(false);
    }
  }

  async function performDelete(roleId: number, targetRoleId?: number) {
    setDeleting(true);
    try {
      await deleteRole({ id: roleId, reassignRoleId: targetRoleId }).unwrap();
      toast.success(t('toast.roles.deleted'));
      setReassignTarget(null);
      setReassignRoleId('');
      refetchRoles();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setDeleting(false);
    }
  }

  async function handleDelete(role: AdminRoleDto) {
    if (role.id === SUPER_ADMIN_ROLE_ID) return;

    if ((role.assignedAdminCount ?? 0) > 0) {
      setReassignTarget(role);
      setReassignRoleId('');
      return;
    }

    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.roles.deleteConfirm', { name: role.name }),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    await performDelete(role.id);
  }

  async function confirmReassignDelete() {
    if (!reassignTarget || !reassignRoleId) return;
    await performDelete(reassignTarget.id, Number(reassignRoleId));
  }

  if (isLoading) return <FormPageSkeleton sections={2} />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('admin.roles.title')} & {t('admin.roles.permissions')}
          </h1>
          <p className="mt-1 text-sm text-gray-500">{t('admin.roles.manageDescription')}</p>
        </div>
        <Button onClick={openCreate}>{t('admin.roles.create')}</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(roles ?? []).map((role) => (
          <Card key={role.id} className="flex flex-col">
            <CardBody className="flex flex-1 flex-col gap-3">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {role.id === SUPER_ADMIN_ROLE_ID ? t('admin.staff.superAdmin') : role.name}
                </h3>
                {role.description && (
                  <p className="mt-1 text-sm text-gray-500">{role.description}</p>
                )}
              </div>
              <div className="flex-1">
                {role.id === SUPER_ADMIN_ROLE_ID ? (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-primary-700">
                      {t('admin.roles.superAdminAccess')}
                    </p>
                    <p className="text-xs text-gray-500">{t('admin.roles.systemRoleHint')}</p>
                  </div>
                ) : (
                  <>
                    <p className="text-sm text-gray-600">
                      <strong>{countDisplayablePermissions(role.permissions)}</strong>{' '}
                      {t('admin.roles.permCount')}
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {sortModulesForDisplay(
                        Object.keys(groupRolePermissionsByModule(role.permissions)),
                      ).map((module) => {
                        const modulePerms = groupRolePermissionsByModule(role.permissions)[module];
                        return (
                          <div key={module} className="text-xs leading-relaxed">
                            <span className="font-medium text-gray-800">
                              {translatePermissionModule(module)}:
                            </span>{' '}
                            <span className="text-gray-600">
                              {formatModulePermissionLabels(modulePerms).join(', ')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
              {role.id !== SUPER_ADMIN_ROLE_ID ? (
                <div className="flex gap-2 border-t border-gray-100 pt-3">
                  <Button size="sm" variant="secondary" className="flex-1" onClick={() => openEdit(role)}>
                    <EditIcon size={14} className="mr-1" />
                    {t('action.edit')}
                  </Button>
                  <Button size="sm" variant="danger" className="flex-1" onClick={() => handleDelete(role)}>
                    <TrashIcon size={14} className="mr-1" />
                    {t('action.delete')}
                  </Button>
                </div>
              ) : (
                <div className="border-t border-gray-100 pt-3">
                  <p className="text-center text-xs text-gray-400">{t('admin.roles.protectedRole')}</p>
                </div>
              )}
            </CardBody>
          </Card>
        ))}
      </div>

      {(creating || editing) && (
        <Modal
          open
          onClose={closeForm}
          title={editing ? t('admin.roles.edit') : t('admin.roles.create')}
          className="max-w-2xl"
        >
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              handleSave();
            }}
            className="space-y-4"
          >
            {error && <Alert variant="error">{error}</Alert>}

            <Input
              label={t('admin.roles.name')}
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              disabled={saving || !!editing}
            />
            <Input
              label={t('admin.roles.description')}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              disabled={saving}
            />

            <div>
              <p className="mb-2 text-sm font-medium text-gray-700">{t('admin.roles.permissions')}</p>
              <PermissionPicker
                groupedPermissions={groupedPermissions}
                selectedIds={form.permissionIds}
                onToggle={togglePermission}
                onToggleModule={toggleModule}
                disabled={saving}
              />
              <p className="mt-2 text-xs text-gray-500">
                {t('admin.roles.selectedCount', { count: String(form.permissionIds.length) })}
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={closeForm} disabled={saving}>
                {t('action.cancel')}
              </Button>
              <Button type="submit" isLoading={saving}>
                {t('common.save')}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {reassignTarget && (
        <Modal
          open
          onClose={() => {
            if (!deleting) {
              setReassignTarget(null);
              setReassignRoleId('');
            }
          }}
          title={t('admin.roles.reassignTitle', { name: reassignTarget.name })}
          className="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              {t('admin.roles.reassignDescription', {
                count: String(reassignTarget.assignedAdminCount ?? 0),
              })}
            </p>
            <Select
              label={t('admin.roles.reassignTo')}
              value={reassignRoleId}
              onChange={(e) => setReassignRoleId(e.target.value)}
              placeholder={t('admin.roles.reassignPlaceholder')}
              options={reassignRoleOptions}
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setReassignTarget(null);
                  setReassignRoleId('');
                }}
                disabled={deleting}
              >
                {t('action.cancel')}
              </Button>
              <Button
                variant="danger"
                onClick={confirmReassignDelete}
                disabled={!reassignRoleId}
                isLoading={deleting}
              >
                {t('action.delete')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
