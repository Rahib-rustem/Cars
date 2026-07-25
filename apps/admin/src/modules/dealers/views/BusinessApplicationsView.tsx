import { useEffect, useMemo, useState, type ReactNode } from 'react';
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
import { formatDateTime, formatShortDate } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { IconAction } from '@/shared/components/IconAction';
import { displayEmail } from '@/shared/utils/otpEmail';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useSidebarPendingCounts } from '@/shared/hooks/useSidebarPendingCounts';
import { ADMIN_UNSEEN_CHANGED_EVENT, getSeenBusinessApplicationIds } from '@/shared/utils/adminUnseen';

function isPdfUrl(url: string): boolean {
  try {
    const path = new URL(url, 'http://localhost').pathname.toLowerCase();
    return path.endsWith('.pdf');
  } catch {
    return url.toLowerCase().split('?')[0].endsWith('.pdf');
  }
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <div className="mt-0.5 text-sm font-medium text-gray-900">{value || '—'}</div>
    </div>
  );
}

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
  const email = displayEmail(detail.applicantEmail);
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

        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('admin.business.section.company')}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('importer.companyName')} value={detail.companyName} />
            <Field
              label={t('importer.taxId')}
              value={<span className="font-mono tracking-wide">{detail.taxId ?? '—'}</span>}
            />
            <Field
              label={t('admin.dealers.businessType')}
              value={(
                <Badge variant={detail.businessType === 'IMPORTER' ? 'blue' : 'gray'}>
                  {t(detail.businessType === 'IMPORTER' ? 'admin.dealers.businessType.importer' : 'admin.dealers.businessType.showroom')}
                </Badge>
              )}
            />
            <Field label={t('importer.city')} value={detail.city} />
            <Field label={t('importer.address')} value={detail.address} />
            <Field
              label={t('importer.website')}
              value={detail.website ? (
                <a href={detail.website} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline">
                  {detail.website}
                </a>
              ) : null}
            />
            {detail.makes.length > 0 && (
              <Field label={t('importer.makes')} value={detail.makes.join(', ')} />
            )}
            <Field label={t('admin.business.submittedAt')} value={formatDateTime(detail.createdAt)} />
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('admin.business.section.contact')}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t('importer.contactPerson')} value={detail.contactPersonName} />
            <Field label={t('admin.business.applicant')} value={detail.applicantName} />
            <Field label={t('admin.business.accountPhone')} value={detail.applicantPhone} />
            <Field label={t('admin.business.accountEmail')} value={email} />
          </div>
        </div>

        {detail.notes?.trim() ? (
          <div>
            <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('admin.business.section.notes')}</h3>
            <p className="whitespace-pre-wrap rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-800">
              {detail.notes}
            </p>
          </div>
        ) : null}

        <div>
          <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('admin.business.section.documents')}</h3>
          <div className="flex flex-wrap gap-2">
            {detail.documents.map((url, index) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                title={t('admin.business.document', { index: String(index + 1) })}
                className="group relative h-16 w-16 overflow-hidden rounded-md border border-gray-200 bg-gray-50 transition hover:border-primary-400"
              >
                {isPdfUrl(url) ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-0.5 px-1 text-center">
                    <span className="text-[10px] font-semibold text-primary-700">{t('admin.business.pdf')}</span>
                    <span className="text-[9px] text-gray-500">{index + 1}</span>
                  </div>
                ) : (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={url}
                      alt={t('admin.business.document', { index: String(index + 1) })}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-0.5 right-0.5 rounded bg-black/60 px-1 text-[9px] font-medium text-white">
                      {index + 1}
                    </span>
                  </>
                )}
              </a>
            ))}
          </div>
        </div>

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
      if (saved.dealerId != null) queueNewDealer(saved.dealerId);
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
