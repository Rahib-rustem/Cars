import { useMemo, useState } from 'react';
import {
  useGetListingReportsQuery,
  useDismissListingReportMutation,
} from '@/services/endpoints/reports/reportsApi';
import type { ListingReport } from '@cars/types';
import { Button } from '@cars/ui/components';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { Modal, useConfirm, useToast } from '@cars/ui/overlays';
import { AlertIcon, CheckIcon, EyeIcon } from '@cars/ui/icons';
import { formatShortDate } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { IconAction } from '@/shared/components/IconAction';
import { PermissionGate } from '@/shared/components/PermissionGate';
import { getApiErrorMessage } from '@/shared/utils/apiError';

function ReportDetailModal({
  report,
  dismissing,
  onClose,
  onDismiss,
}: {
  report: ListingReport;
  dismissing: boolean;
  onClose: () => void;
  onDismiss: (id: number) => void;
}) {
  return (
    <Modal
      open
      onClose={onClose}
      title={t('admin.reports.detailTitle', { id: String(report.id) })}
      className="max-w-lg"
    >
      <div className="space-y-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            {t('admin.reports.car')}
          </p>
          <p className="mt-1 text-sm text-gray-900">
            {report.carMake && report.carModel ? `${report.carMake} ${report.carModel}` : '—'}
            {report.carId != null && <span className="ml-1 text-gray-400">(#{report.carId})</span>}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            {t('admin.reports.reporter')}
          </p>
          <p className="mt-1 text-sm text-gray-900">{report.reporterName?.trim() || '—'}</p>
          <p className="text-sm text-gray-500">{report.reporterEmail ?? '—'}</p>
          {report.reporterPhone && <p className="text-sm text-gray-500">{report.reporterPhone}</p>}
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
            {t('admin.reports.reason')}
          </p>
          <p className="mt-1 text-sm text-gray-900">{t(`listing.report.reason.${report.reason}`)}</p>
        </div>

        {report.message && (
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
              {t('admin.reports.message')}
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-gray-900">{report.message}</p>
          </div>
        )}

        <p className="text-xs text-gray-400">{formatShortDate(report.createdAt)}</p>

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
          <Button variant="ghost" onClick={onClose} disabled={dismissing}>
            {t('action.cancel')}
          </Button>
          <PermissionGate permission="reports.delete">
            <Button
              variant="primary"
              isLoading={dismissing}
              onClick={() => onDismiss(report.id)}
            >
              {t('admin.reports.dismiss')}
            </Button>
          </PermissionGate>
        </div>
      </div>
    </Modal>
  );
}

export function ReportsView() {
  const table = useServerTable(20);
  const toast = useToast();
  const confirm = useConfirm();
  const { data: page, isLoading, isFetching } = useGetListingReportsQuery(table.queryParams);
  const [dismissReport] = useDismissListingReportMutation();
  const [dismissingId, setDismissingId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ListingReport | null>(null);

  const columns = useMemo<DataTableColumn<ListingReport>[]>(
    () => [
      {
        key: 'car',
        label: t('admin.reports.car'),
        render: (item) => (
          <div>
            <span className="font-medium">
              {item.carMake && item.carModel ? `${item.carMake} ${item.carModel}` : '—'}
            </span>
            {item.carId != null && <p className="text-xs text-gray-500">#{item.carId}</p>}
          </div>
        ),
      },
      {
        key: 'reporter',
        label: t('admin.reports.reporter'),
        render: (item) => (
          <div>
            {item.reporterName?.trim() ? <span>{item.reporterName}</span> : <span>—</span>}
            {item.reporterEmail && <p className="text-xs text-gray-500">{item.reporterEmail}</p>}
          </div>
        ),
      },
      {
        key: 'reason',
        label: t('admin.reports.reason'),
        render: (item) => (
          <span className="whitespace-nowrap text-sm">{t(`listing.report.reason.${item.reason}`)}</span>
        ),
      },
      {
        key: 'message',
        label: t('admin.reports.message'),
        render: (item) => (
          <span className="line-clamp-2 max-w-sm text-sm">{item.message || '—'}</span>
        ),
      },
      {
        key: 'createdAt',
        label: t('admin.business.submittedAt'),
        render: (item) => formatShortDate(item.createdAt),
      },
    ],
    [],
  );

  async function handleDismiss(id: number) {
    const ok = await confirm({
      title: t('admin.reports.dismiss'),
      message: t('admin.reports.dismissConfirm'),
      confirmLabel: t('admin.reports.dismiss'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    setDismissingId(id);
    try {
      await dismissReport(id).unwrap();
      setDetail(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
    } finally {
      setDismissingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
          <AlertIcon size={18} />
        </span>
        <h1 className="text-2xl font-bold text-gray-900">{t('admin.reports.title')}</h1>
      </div>

      <DataTable
        columns={columns}
        data={page?.content ?? []}
        labels={getTableLabels()}
        loading={isLoading || isFetching}
        storageKey="admin-listing-reports"
        serverSide
        filterable={false}
        pagination={table.paginationProps(page)}
        rowKey="id"
        onRowClick={(item) => setDetail(item)}
        actions={(item) => (
          <div className="flex gap-1">
            <IconAction title={t('action.view')} onClick={() => setDetail(item)}>
              <EyeIcon size={16} />
            </IconAction>
            <PermissionGate permission="reports.delete">
              <IconAction
                title={t('admin.reports.dismiss')}
                variant="primary"
                isLoading={dismissingId === item.id}
                onClick={() => void handleDismiss(item.id)}
              >
                <CheckIcon size={16} />
              </IconAction>
            </PermissionGate>
          </div>
        )}
      />

      {detail && (
        <ReportDetailModal
          report={detail}
          dismissing={dismissingId === detail.id}
          onClose={() => setDetail(null)}
          onDismiss={(id) => void handleDismiss(id)}
        />
      )}
    </div>
  );
}
