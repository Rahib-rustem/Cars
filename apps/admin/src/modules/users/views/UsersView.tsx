import { useMemo } from 'react';
import { useGetUsersQuery, useEnableUserMutation, useDisableUserMutation } from '@/services/endpoints/users/usersApi';
import type { AdminUser } from '@cars/types';
import { Button, Badge } from '@cars/ui/components';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { formatShortDate } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';

const ROLE_COLORS: Record<string, 'blue' | 'green' | 'gray'> = {
  BUYER: 'blue',
  DEALER: 'green',
};

export function UsersView() {
  const table = useServerTable(20);
  const { data: page, isLoading, isFetching } = useGetUsersQuery(table.queryParams);
  const [enableUser] = useEnableUserMutation();
  const [disableUser] = useDisableUserMutation();

  async function toggle(id: number, enabled: boolean) {
    await (enabled ? disableUser(id) : enableUser(id));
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
        key: 'createdAt',
        label: t('admin.users.registered'),
        sortable: true,
        render: (u) => <span className="text-gray-500">{formatShortDate(u.createdAt)}</span>,
      },
    ],
    [],
  );

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">{t('admin.users.title')}</h1>

      <DataTable
        columns={columns}
        data={page?.content ?? []}
        labels={getTableLabels()}
        loading={isLoading || isFetching}
        emptyIcon="👤"
        storageKey="admin-users"
        selectable
        serverSide
        searchValue={table.search}
        onSearchChange={table.setSearch}
        sort={table.sort}
        onSortChange={table.setSort}
        pagination={table.paginationProps(page)}
        rowKey="id"
        actions={(u) => (
          <Button
            size="sm"
            variant={u.enabled ? 'danger' : 'secondary'}
            onClick={() => toggle(u.id, u.enabled)}
          >
            {u.enabled ? t('action.block') : t('action.enable')}
          </Button>
        )}
      />
    </div>
  );
}
