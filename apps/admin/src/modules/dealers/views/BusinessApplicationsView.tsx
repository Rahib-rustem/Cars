import { useEffect, useMemo, useState } from 'react';
import {
  useGetImporterApplicationsQuery,
  useApproveImporterApplicationMutation,
  useRejectImporterApplicationMutation,
} from '@/services/endpoints/dealers/dealersApi';
import type { ImporterApplication } from '@cars/types';
import { Badge, Button } from '@cars/ui/components';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { Modal, useConfirm, useToast } from '@cars/ui/overlays';
import { CheckIcon, EyeIcon, XCircleIcon } from '@cars/ui/icons';
import { formatShortDate } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { IconAction } from '@/shared/components/IconAction';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useSidebarPendingCounts } from '@/shared/hooks/useSidebarPendingCounts';
import { ADMIN_UNSEEN_CHANGED_EVENT, getSeenBusinessApplicationIds } from '@/shared/utils/adminUnseen';
import { ImporterApplicationSummary } from '../components/ImporterApplicationSummary';

function BusinessApplicationDetailModal({
  detail,
  loadingAction,
  onClose,
  onApprove,
  onReject,
}: {
  detail: ImporterApplication;
  loadingAction: { id: number; action: 'approve' | 'reject' } | null;
  onClose: () => void;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
}) {
  const approving = loadingAction?.id === detail.id && loadingAction.action === 'approve';
  const rejecting = loadingAction?.id === detail.id && loadingAction.action === 'reject';
  const busy = approving || rejecting;

  return (
    <Modal
      open
      onClose={onClose}
      title={t('admin.business.applicationId', { id: String(detail.id) })}
      className="max-w-3xl"
    >
      <div className="space-y-5">
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {t('admin.business.verifyHint')}
        </div>

        <ImporterApplicationSummary detail={detail} />

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {t('action.cancel')}
          </Button>
          <Button
            variant="danger"
            isLoading={rejecting}
            disabled={busy}
            onClick={() => onReject(detail.id)}
          >
            {t('action.reject')}
          </Button>
          <Button
            isLoading={approving}
            disabled={busy}
            onClick={() => onApprove(detail.id)}
          >
            {t('action.approve')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function BusinessApplicationsView() {
  const table = useServerTable(20);
  const toast = useToast();
  const confirm = useConfirm();
  const { markBusinessAppSeen, queueNewDealer } = useSidebarPendingCounts();
  const { data: page, isLoading, isFetching } = useGetImporterApplicationsQuery(table.queryParams);
  const [approve] = useApproveImporterApplicationMutation();
  const [reject] = useRejectImporterApplicationMutation();
  const [loadingAction, setLoadingAction] = useState<{ id: number; action: 'approve' | 'reject' } | null>(null);
  const [detail, setDetail] = useState<ImporterApplication | null>(null);
  const [seenTick, setSeenTick] = useState(0);
  const seenIds = useMemo(() => getSeenBusinessApplicationIds(), [seenTick]);

  useEffect(() => {
    const onChange = () => setSeenTick((n) => n + 1);
    window.addEventListener(ADMIN_UNSEEN_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(ADMIN_UNSEEN_CHANGED_EVENT, onChange);
  }, []);

  useEffect(() => {
    if (!detail) return;
    markBusinessAppSeen(detail.id);
  }, [detail, markBusinessAppSeen]);

  const columns = useMemo<DataTableColumn<ImporterApplication>[]>(
    () => [
      {
        key: 'companyName',
        label: t('importer.companyName'),
        render: (item) => (
          <div>
            <span className="inline-flex items-center gap-2 font-medium">
              {item.companyName}
              {!seenIds.has(item.id) && (
                <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" aria-hidden />
              )}
            </span>
            <p className="text-xs text-gray-500">{item.city ?? '—'}</p>
          </div>
        ),
      },
      {
        key: 'taxId',
        label: t('importer.taxId'),
        render: (item) => <span className="font-mono text-sm">{item.taxId ?? '—'}</span>,
      },
      {
        key: 'applicant',
        label: t('admin.business.applicant'),
        render: (item) => {
          const name = item.contactPersonName?.trim() || item.applicantName?.trim();
          const phone = item.applicantPhone?.trim();
          if (!name && !phone) return '—';
          return (
            <div className="flex flex-col">
              {name ? <span>{name}</span> : null}
              {phone ? <span className={name ? 'text-xs text-gray-500' : undefined}>{phone}</span> : null}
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
      {
        key: 'documents',
        label: t('importer.documents'),
        render: (item) => String(item.documents.length),
      },
      {
        key: 'createdAt',
        label: t('admin.business.submittedAt'),
        render: (item) => formatShortDate(item.createdAt),
      },
    ],
    [seenIds],
  );

  async function handleApprove(id: number) {
    setLoadingAction({ id, action: 'approve' });
    try {
      markBusinessAppSeen(id);
      const saved = await approve(id).unwrap();
      if (saved.dealerId != null) queueNewDealer(saved.dealerId, saved.businessType);
      toast.success(t('importer.status.approved'));
      setDetail(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
    } finally {
      setLoadingAction(null);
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
    setLoadingAction({ id, action: 'reject' });
    try {
      markBusinessAppSeen(id);
      await reject({ id }).unwrap();
      setDetail(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
    } finally {
      setLoadingAction(null);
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
        onRowClick={(item) => setDetail(item)}
        actions={(item) => (
          <div className="flex gap-1">
            <IconAction title={t('action.view')} onClick={() => setDetail(item)}>
              <EyeIcon size={16} />
            </IconAction>
            <IconAction title={t('action.approve')} variant="primary" onClick={() => void handleApprove(item.id)} isLoading={loadingAction?.id === item.id && loadingAction.action === 'approve'}>
              <CheckIcon size={16} />
            </IconAction>
            <IconAction title={t('action.reject')} variant="danger" onClick={() => void handleReject(item.id)} isLoading={loadingAction?.id === item.id && loadingAction.action === 'reject'}>
              <XCircleIcon size={16} />
            </IconAction>
          </div>
        )}
      />

      {detail && (
        <BusinessApplicationDetailModal
          detail={detail}
          loadingAction={loadingAction}
          onClose={() => setDetail(null)}
          onApprove={(id) => void handleApprove(id)}
          onReject={(id) => void handleReject(id)}
        />
      )}
    </div>
  );
}
