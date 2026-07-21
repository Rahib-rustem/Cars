import { useMemo, useState } from 'react';
import {
  useGetUsersQuery,
  useEnableUserMutation,
  useDisableUserMutation,
  useDeleteUserMutation,
} from '@/services/endpoints/users/usersApi';
import { useUpdateListingTrustMutation } from '@/services/endpoints/ai/aiApi';
import type { AdminUser } from '@cars/types';
import { Button, Badge } from '@cars/ui/components';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { BanIcon, EditIcon, TrashIcon, UnlockIcon } from '@cars/ui/icons';
import { useConfirm, useToast } from '@cars/ui/overlays';
import { formatShortDate } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { PermissionGate } from '@/shared/components/PermissionGate';
import { isOtpPlaceholderEmail } from '@/shared/utils/otpEmail';
import { IconAction } from '@/shared/components/IconAction';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { UserFormModal } from '@/modules/users/components/UserFormModal';
import { getApiErrorMessage } from '@/shared/utils/apiError';

const ROLE_COLORS: Record<string, 'blue' | 'green' | 'gray'> = {
  BUYER: 'blue',
  DEALER: 'green',
};

export function UsersView() {
  const { hasPermission } = usePermissions();
  const canUpdate = hasPermission('users.update');
  const canDelete = hasPermission('users.delete');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const table = useServerTable(20);
  const { data: page, isLoading, isFetching } = useGetUsersQuery(table.queryParams);
  const [enableUser] = useEnableUserMutation();
  const [disableUser] = useDisableUserMutation();
  const [deleteUser] = useDeleteUserMutation();
  const [updateTrust] = useUpdateListingTrustMutation();
  const confirm = useConfirm();
  const toast = useToast();
  const canManageAi = hasPermission('ai.manage');

  async function toggle(id: number, enabled: boolean) {
    try {
      await (enabled ? disableUser(id) : enableUser(id)).unwrap();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleDelete(u: AdminUser) {
    const ok = await confirm({
      title: t('action.delete'),
      message: t('admin.users.deleteConfirm', { name: `${u.firstName} ${u.lastName}` }),
      confirmLabel: t('action.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteUser(u.id).unwrap();
      toast.success(t('toast.users.deleted'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  const columns = useMemo<DataTableColumn<AdminUser>[]>(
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
      {
        key: 'email',
        label: t('auth.email'),
        sortable: true,
        render: (u) =>
          isOtpPlaceholderEmail(u.email) ? (
            <span className="inline-flex items-center gap-1.5 text-gray-500">
              <Badge variant="gray">{t('admin.users.otpSignup')}</Badge>
              <span>{u.phone}</span>
            </span>
          ) : (
            u.email
          ),
      },
      {
        key: 'role',
        label: t('admin.users.role'),
        sortable: true,
        render: (u) => <Badge variant={ROLE_COLORS[u.role] ?? 'gray'}>{u.role}</Badge>,
      },
      {
        key: 'enabled',
        label: t('car.status'),
        sortable: true,
        render: (u) =>
          u.enabled ? (
            <Badge variant="green">{t('status.active')}</Badge>
          ) : (
            <Badge variant="red">{t('status.inactive')}</Badge>
          ),
      },
      {
        key: 'listingTrust',
        label: t('admin.users.trust'),
        render: (u) => (
          <Badge variant={u.listingTrust === 'TRUSTED' ? 'green' : 'gray'}>
            {u.listingTrust ?? 'UNTRUSTED'}
          </Badge>
        ),
      },
      {
        key: 'createdAt',
        label: t('admin.users.registered'),
        sortable: true,
        render: (u) => <span className="text-gray-500">{formatShortDate(u.createdAt)}</span>,
      },
    ],
    [],
  );

  async function toggleTrust(u: AdminUser) {
    const next = u.listingTrust === 'TRUSTED' ? 'UNTRUSTED' : 'TRUSTED';
    try {
      await updateTrust({ userId: u.id, listingTrust: next }).unwrap();
      toast.success(t('admin.users.trustUpdated'));
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.users.title')}</h1>
        <PermissionGate permission="users.create">
          <Button onClick={() => setCreating(true)}>{t('admin.users.create')}</Button>
        </PermissionGate>
      </div>

      <DataTable
        columns={columns}
        data={page?.content ?? []}
        labels={getTableLabels()}
        loading={isLoading || isFetching}
        emptyIcon="👤"
        storageKey="admin-users"
        selectable={canUpdate || canDelete}
        serverSide
        searchValue={table.search}
        onSearchChange={table.setSearch}
        sort={table.sort}
        onSortChange={table.setSort}
        pagination={table.paginationProps(page)}
        rowKey="id"
        onRowClick={(u) => {
          if (canUpdate) setEditing(u);
        }}
        actions={(u) => (
          <div className="flex flex-nowrap items-center gap-1">
            <PermissionGate permission="users.update">
              <IconAction title={t('action.edit')} onClick={() => setEditing(u)}>
                <EditIcon size={16} />
              </IconAction>
            </PermissionGate>
            <PermissionGate permission="users.update">
              <IconAction
                title={u.enabled ? t('action.block') : t('action.enable')}
                variant={u.enabled ? 'danger' : 'ghost'}
                onClick={() => toggle(u.id, u.enabled)}
              >
                {u.enabled ? <BanIcon size={16} /> : <UnlockIcon size={16} />}
              </IconAction>
            </PermissionGate>
            {canManageAi && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => void toggleTrust(u)}
              >
                {u.listingTrust === 'TRUSTED'
                  ? t('admin.users.markUntrusted')
                  : t('admin.users.markTrusted')}
              </Button>
            )}
            <PermissionGate permission="users.delete">
              <IconAction title={t('action.delete')} variant="danger" onClick={() => handleDelete(u)}>
                <TrashIcon size={16} />
              </IconAction>
            </PermissionGate>
          </div>
        )}
      />

      {creating && <UserFormModal onClose={() => setCreating(false)} />}
      {editing && <UserFormModal user={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
