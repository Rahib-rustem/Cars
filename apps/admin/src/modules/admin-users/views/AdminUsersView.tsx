import { useMemo, useState } from 'react';
import {
  useGetAdminStaffQuery,
  useCreateAdminStaffMutation,
  useUpdateAdminStaffMutation,
  useDeleteAdminStaffMutation,
} from '@/services/endpoints/admin-staff/adminStaffApi';
import {
  useGetRolesQuery,
  useGetPermissionsQuery,
  useCreateRoleMutation,
  useCreatePermissionsBatchMutation,
} from '@/services/endpoints/roles/rolesApi';
import type { AdminStaffDto } from '@cars/types';
import { Button, Input, Badge, Alert, FormPageSkeleton, Select } from '@cars/ui/components';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { Modal, useConfirm, useToast } from '@cars/ui/overlays';
import { t } from '@/shared/utils/t';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { formatShortDate } from '@cars/shared';
import { PermissionPicker } from '@/shared/components/PermissionPicker';
import {
  getAllSystemPermissions,
  groupPermissionsByModule,
  preparePermissionsForSave,
} from '@/shared/utils/systemPermissions';

const SUPER_ADMIN_ROLE_ID = 1;

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  roleId: string;
  enabled: boolean;
}

const EMPTY_FORM: FormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  roleId: '',
  enabled: true,
};

type FieldErrors = Partial<Record<keyof FormState | 'general', string>>;

export function AdminUsersView() {
  const { data: staff, isLoading, isError: staffError, error: staffQueryError } = useGetAdminStaffQuery();
  const { data: roles, refetch: refetchRoles } = useGetRolesQuery();
  const { data: dbPermissions, refetch: refetchPermissions, isError: permissionsError } = useGetPermissionsQuery();
  const [createStaff] = useCreateAdminStaffMutation();
  const [updateStaff] = useUpdateAdminStaffMutation();
  const [deleteStaff] = useDeleteAdminStaffMutation();
  const [createRole] = useCreateRoleMutation();
  const [createPermissionsBatch] = useCreatePermissionsBatchMutation();
  const confirm = useConfirm();
  const toast = useToast();

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminStaffDto | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [createNewRole, setCreateNewRole] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRolePermIds, setNewRolePermIds] = useState<Array<number | string>>([]);

  const systemPermissions = useMemo(
    () => getAllSystemPermissions(Array.isArray(dbPermissions) ? dbPermissions : []),
    [dbPermissions],
  );
  const groupedPermissions = useMemo(
    () => groupPermissionsByModule(systemPermissions),
    [systemPermissions],
  );

  const assignableRoles = useMemo(
    () => (roles ?? []).filter((r) => r.id !== SUPER_ADMIN_ROLE_ID),
    [roles],
  );

  const roleOptions = useMemo(
    () => assignableRoles.map((r) => ({ value: String(r.id), label: r.name })),
    [assignableRoles],
  );

  const columns = useMemo<DataTableColumn<AdminStaffDto>[]>(
    () => [
      {
        key: 'firstName',
        label: t('auth.name.first'),
        sortable: true,
        render: (u) => (
          <span className="font-medium">
            {u.firstName} {u.lastName}
          </span>
        ),
      },
      { key: 'email', label: t('auth.email'), sortable: true },
      {
        key: 'role',
        label: t('admin.roles.title'),
        render: (u) =>
          u.superAdmin ? (
            <Badge variant="blue">{t('admin.staff.superAdmin')}</Badge>
          ) : u.role ? (
            <Badge variant="gray">{u.role.name}</Badge>
          ) : (
            <Badge variant="gray">{t('admin.staff.noRole')}</Badge>
          ),
      },
      {
        key: 'enabled',
        label: t('car.status'),
        render: (u) =>
          u.enabled ? (
            <Badge variant="green">{t('status.active')}</Badge>
          ) : (
            <Badge variant="red">{t('status.inactive')}</Badge>
          ),
      },
      {
        key: 'createdAt',
        label: t('admin.users.registered'),
        render: (u) => (
          <span className="text-gray-500">{formatShortDate(u.createdAt)}</span>
        ),
      },
    ],
    [],
  );

  function openCreate() {
    setCreating(true);
    setEditing(null);
    setForm(EMPTY_FORM);
    setCreateNewRole(false);
    setNewRoleName('');
    setNewRolePermIds([]);
    setErrors({});
  }

  function openEdit(member: AdminStaffDto) {
    setEditing(member);
    setCreating(false);
    setForm({
      firstName: member.firstName,
      lastName: member.lastName,
      email: member.email,
      phone: member.phone,
      password: '',
      roleId: member.role ? String(member.role.id) : '',
      enabled: member.enabled,
    });
    setErrors({});
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
    setCreateNewRole(false);
    setNewRoleName('');
    setNewRolePermIds([]);
    setErrors({});
  }

  function toggleNewRolePerm(id: number | string) {
    setNewRolePermIds((prev) =>
      prev.some((x) => String(x) === String(id))
        ? prev.filter((x) => String(x) !== String(id))
        : [...prev, id],
    );
  }

  function toggleNewRoleModule(module: string) {
    const moduleIds = (groupedPermissions[module] ?? []).map((p) => p.id);
    setNewRolePermIds((prev) => {
      const allSelected = moduleIds.every((id) => prev.some((x) => String(x) === String(id)));
      if (allSelected) {
        return prev.filter((id) => !moduleIds.some((mid) => String(mid) === String(id)));
      }
      const merged = [...prev];
      moduleIds.forEach((id) => {
        if (!merged.some((x) => String(x) === String(id))) merged.push(id);
      });
      return merged;
    });
  }

  function validate(isEdit: boolean): boolean {
    const next: FieldErrors = {};
    if (!form.firstName.trim()) next.firstName = t('auth.error.required.first');
    if (!form.lastName.trim()) next.lastName = t('auth.error.required.last');
    if (!form.email.trim() || !form.email.includes('@')) next.email = t('auth.error.email');
    if (!form.phone.trim()) next.phone = t('auth.error.phone');
    if (!isEdit && form.password.length < 8) next.password = t('auth.error.password.min');
    if (!createNewRole && !form.roleId) next.roleId = t('admin.staff.roleRequired');
    if (createNewRole && !newRoleName.trim()) next.roleId = t('admin.staff.newRoleNameRequired');
    if (createNewRole && newRolePermIds.length === 0) next.roleId = t('admin.roles.permissionsRequired');
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSave() {
    const isEdit = !!editing;
    if (!validate(isEdit)) return;

    setSaving(true);
    setErrors({});
    try {
      let roleId = Number(form.roleId);

      if (createNewRole) {
        const { permissionIds, permissionKeys } = preparePermissionsForSave(
          newRolePermIds,
          systemPermissions,
        );
        if (permissionKeys.length === 0) {
          setErrors({ roleId: t('admin.roles.permissionsRequired') });
          setSaving(false);
          return;
        }

        const missingKeys = permissionKeys.filter(
          (key) => !systemPermissions.find((p) => p.key === key)?.existsInDb,
        );
        if (missingKeys.length > 0) {
          await createPermissionsBatch(missingKeys).unwrap();
          await refetchPermissions();
        }

        const newRole = await createRole({
          name: newRoleName.trim(),
          permissionIds: permissionIds.length > 0 ? permissionIds : undefined,
          permissions: permissionKeys,
        }).unwrap();
        roleId = newRole.id;
        refetchRoles();
      }

      if (isEdit && editing) {
        await updateStaff({
          id: editing.id,
          body: {
            firstName: form.firstName.trim(),
            lastName: form.lastName.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
            enabled: form.enabled,
            roleId,
            ...(form.password ? { password: form.password } : {}),
          },
        }).unwrap();
        toast.success(t('toast.staff.updated'));
      } else {
        await createStaff({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          roleId,
        }).unwrap();
        toast.success(t('toast.staff.created'));
      }
      closeForm();
    } catch (err) {
      setErrors({ general: getApiErrorMessage(err, t('common.error'), t) });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(member: AdminStaffDto) {
    if (member.superAdmin) return;
    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.staff.deleteConfirm', { name: `${member.firstName} ${member.lastName}` }),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteStaff(member.id).unwrap();
      toast.success(t('toast.staff.deleted'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  if (isLoading) return <FormPageSkeleton sections={2} />;

  const staffLoadError =
    staffError && staffQueryError
      ? getApiErrorMessage(staffQueryError, t('common.error'), t)
      : null;

  return (
    <div className="space-y-5">
      {(staffLoadError || permissionsError) && (
        <Alert variant="error">{staffLoadError ?? t('admin.roles.accessDenied')}</Alert>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('admin.staff.title')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('admin.staff.description')}</p>
        </div>
        <Button onClick={openCreate}>{t('admin.staff.create')}</Button>
      </div>

      <DataTable
        columns={columns}
        data={staff ?? []}
        labels={getTableLabels()}
        storageKey="admin-staff"
        searchable
        rowKey="id"
        onRowClick={(member) => {
          if (!member.superAdmin) openEdit(member);
        }}
        actions={(member) =>
          member.superAdmin ? (
            <span className="text-xs text-gray-400">{t('admin.staff.systemAdmin')}</span>
          ) : (
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => openEdit(member)}>
                {t('action.edit')}
              </Button>
              <Button size="sm" variant="danger" onClick={() => handleDelete(member)}>
                {t('action.delete')}
              </Button>
            </div>
          )
        }
      />

      {(creating || editing) && (
        <Modal
          open
          onClose={closeForm}
          title={editing ? t('admin.staff.edit') : t('admin.staff.create')}
          className="max-w-lg"
        >
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              handleSave();
            }}
            className="space-y-4"
          >
            {errors.general && <Alert variant="error">{errors.general}</Alert>}

            <div className="grid grid-cols-2 gap-3">
              <Input
                label={t('auth.name.first')}
                value={form.firstName}
                onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))}
                error={errors.firstName}
                disabled={saving}
              />
              <Input
                label={t('auth.name.last')}
                value={form.lastName}
                onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))}
                error={errors.lastName}
                disabled={saving}
              />
            </div>

            <Input
              label={t('auth.email')}
              type="text"
              inputMode="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              error={errors.email}
              disabled={saving}
            />

            <Input
              label={t('auth.phone')}
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              error={errors.phone}
              disabled={saving}
            />

            <Input
              label={editing ? t('admin.staff.passwordOptional') : t('auth.password')}
              type="password"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              error={errors.password}
              disabled={saving}
            />

            {!editing && (
              <div className="space-y-3">
                <p className="text-sm font-medium text-gray-700">{t('admin.roles.title')}</p>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={!createNewRole}
                    onChange={() => setCreateNewRole(false)}
                    disabled={saving}
                  />
                  {t('admin.staff.useExistingRole')}
                </label>
                {!createNewRole && (
                  <Select
                    value={form.roleId}
                    onChange={(e) => setForm((p) => ({ ...p, roleId: e.target.value }))}
                    options={roleOptions}
                    placeholder={t('admin.staff.selectRole')}
                    error={errors.roleId}
                    disabled={saving}
                  />
                )}
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    checked={createNewRole}
                    onChange={() => setCreateNewRole(true)}
                    disabled={saving}
                  />
                  {t('admin.staff.createNewRole')}
                </label>
                {createNewRole && (
                  <div className="space-y-3 border-l-2 border-primary-100 pl-4">
                    <Input
                      label={t('admin.roles.name')}
                      value={newRoleName}
                      onChange={(e) => setNewRoleName(e.target.value)}
                      disabled={saving}
                    />
                    <PermissionPicker
                      groupedPermissions={groupedPermissions}
                      selectedIds={newRolePermIds}
                      onToggle={toggleNewRolePerm}
                      onToggleModule={toggleNewRoleModule}
                      disabled={saving}
                    />
                  </div>
                )}
                {errors.roleId && createNewRole && (
                  <p className="text-xs text-red-600">{errors.roleId}</p>
                )}
              </div>
            )}

            {editing && (
              <Select
                label={t('admin.roles.title')}
                value={form.roleId}
                onChange={(e) => setForm((p) => ({ ...p, roleId: e.target.value }))}
                options={roleOptions}
                placeholder={t('admin.staff.selectRole')}
                error={errors.roleId}
                disabled={saving || !!editing?.superAdmin}
              />
            )}

            {editing && !editing.superAdmin && (
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
                  disabled={saving}
                />
                {t('status.active')}
              </label>
            )}

            <div className="flex justify-end gap-2 pt-2">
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
    </div>
  );
}
