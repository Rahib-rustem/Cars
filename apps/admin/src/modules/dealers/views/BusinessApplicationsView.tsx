import { useMemo, useState } from 'react';
import {
  useGetImporterApplicationsQuery,
  useApproveImporterApplicationMutation,
  useRejectImporterApplicationMutation,
} from '@/services/endpoints/dealers/dealersApi';
import type { ImporterApplication } from '@cars/types';
import { Badge } from '@cars/ui/components';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { useConfirm, useToast } from '@cars/ui/overlays';
import { CheckIcon, XCircleIcon } from '@cars/ui/icons';
import { formatShortDate } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { IconAction } from '@/shared/components/IconAction';
import { displayEmail } from '@/shared/utils/otpEmail';
import { getApiErrorMessage } from '@/shared/utils/apiError';

export function BusinessApplicationsView() {
  const table = useServerTable(20);
  const toast = useToast();
  const confirm = useConfirm();
  const { data: page, isLoading, isFetching } = useGetImporterApplicationsQuery(table.queryParams);
  const [approve] = useApproveImporterApplicationMutation();
  const [reject] = useRejectImporterApplicationMutation();
  const [loadingId, setLoadingId] = useState<number | null>(null);

  const columns = useMemo<DataTableColumn<ImporterApplication>[]>(
    () => [
      { key: 'companyName', label: t('importer.companyName'), render: (item) => <span className="font-medium">{item.companyName}</span> },
      {
        key: 'applicant',
        label: t('admin.business.applicant'),
        render: (item) => {
          const email = displayEmail(item.applicantEmail);
          return (
            <div className="flex flex-col">
              <span>{item.applicantName ?? '—'}</span>
              <span className="text-xs text-gray-500">{item.applicantPhone ?? email ?? ''}</span>
            </div>
          );
        },
      },
      {
        key: 'businessType',
        label: t('admin.dealers.businessType'),
        render: (item) => (
          <Badge variant={item.businessType === 'IMPORTER' ? 'blue' : 'gray'}>
            {t(item.businessType === 'IMPORTER' ? 'admin.dealers.businessType.importer' : 'admin.dealers.businessType.showroom')}
          </Badge>
        ),
      },
      { key: 'makes', label: t('importer.makes'), render: (item) => (item.makes.length > 0 ? item.makes.join(', ') : '—') },
      {
        key: 'documents',
        label: t('importer.documents'),
        render: (item) => (
          <div className="flex flex-wrap gap-2">
            {item.documents.map((url, index) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 hover:underline"
              >
                {t('admin.business.document', { index: String(index + 1) })}
              </a>
            ))}
          </div>
        ),
      },
      { key: 'createdAt', label: t('admin.users.registered'), render: (item) => formatShortDate(item.createdAt) },
    ],
    [],
  );

  async function handleApprove(id: number) {
    setLoadingId(id);
    try {
      await approve(id).unwrap();
      toast.success(t('importer.status.approved'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
    } finally {
      setLoadingId(null);
    }
  }

  async function handleReject(id: number) {
    const ok = await confirm({
      title: t('action.reject'),
      message: t('admin.business.rejectConfirm'),
      confirmLabel: t('action.reject'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    setLoadingId(id);
    try {
      await reject({ id }).unwrap();
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">{t('admin.business.title')}</h1>
      <DataTable
        columns={columns}
        data={page?.content ?? []}
        labels={getTableLabels()}
        loading={isLoading || isFetching}
        storageKey="admin-business-applications"
        serverSide
        searchValue={table.search}
        onSearchChange={table.setSearch}
        sort={table.sort}
        onSortChange={table.setSort}
        pagination={table.paginationProps(page)}
        rowKey="id"
        actions={(item) => (
          <div className="flex gap-1">
            <IconAction title={t('action.approve')} variant="primary" onClick={() => void handleApprove(item.id)} isLoading={loadingId === item.id}>
              <CheckIcon size={16} />
            </IconAction>
            <IconAction title={t('action.reject')} variant="danger" onClick={() => void handleReject(item.id)} isLoading={loadingId === item.id}>
              <XCircleIcon size={16} />
            </IconAction>
          </div>
        )}
      />
    </div>
  );
}
