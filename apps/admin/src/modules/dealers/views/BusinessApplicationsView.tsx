import { useEffect, useMemo, useState } from 'react';
import {
  useGetImporterApplicationsQuery,
  useUpdateImporterApplicationMutation,
  useApproveImporterApplicationMutation,
  useRejectImporterApplicationMutation,
} from '@/services/endpoints/dealers/dealersApi';
import type { ImporterApplication } from '@cars/types';
import { Badge, Button, Input, Textarea } from '@cars/ui/components';
import { DataTable, type DataTableColumn } from '@cars/ui/data-table';
import { Modal, useToast } from '@cars/ui/overlays';
import { CheckIcon, EditIcon, EyeIcon, XCircleIcon } from '@cars/ui/icons';
import { formatShortDate } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { useServerTable } from '@/shared/hooks/useServerTable';
import { getTableLabels } from '@/shared/utils/tableLabels';
import { IconAction } from '@/shared/components/IconAction';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useSidebarPendingCounts } from '@/shared/hooks/useSidebarPendingCounts';
import { ADMIN_UNSEEN_CHANGED_EVENT, getSeenBusinessApplicationIds } from '@/shared/utils/adminUnseen';
import { ImporterApplicationSummary } from '../components/ImporterApplicationSummary';

const REJECT_REASON_MIN = 10;

interface EditFormState {
  companyName: string;
  taxId: string;
  website: string;
  notes: string;
}

function toEditForm(detail: ImporterApplication): EditFormState {
  return {
    companyName: detail.companyName,
    taxId: detail.taxId ?? '',
    website: detail.website ?? '',
    notes: detail.notes ?? '',
  };
}

function EditImporterApplicationForm({
  form,
  onChange,
  errors,
}: {
  form: EditFormState;
  onChange: (next: EditFormState) => void;
  errors: Partial<Record<keyof EditFormState, string>>;
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={t('importer.companyName')}
          value={form.companyName}
          onChange={(e) => onChange({ ...form, companyName: e.target.value })}
          error={errors.companyName}
          required
        />
        <Input
          label={t('importer.taxId')}
          value={form.taxId}
          onChange={(e) => onChange({ ...form, taxId: e.target.value })}
          error={errors.taxId}
          required
        />
        <Input
          label={t('importer.website')}
          value={form.website}
          onChange={(e) => onChange({ ...form, website: e.target.value })}
          error={errors.website}
        />
      </div>
      <Textarea
        label={t('importer.notes')}
        value={form.notes}
        onChange={(e) => onChange({ ...form, notes: e.target.value })}
        error={errors.notes}
        rows={4}
        maxLength={2000}
        required
      />
    </div>
  );
}

export function RejectApplicationModal({
  loading,
  onClose,
  onConfirm,
}: {
  loading: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const tooShort = reason.trim().length > 0 && reason.trim().length < REJECT_REASON_MIN;
  const valid = reason.trim().length >= REJECT_REASON_MIN;

  return (
    <Modal open onClose={onClose} title={t('admin.business.rejectTitle')}>
      <div className="space-y-4">
        <Textarea
          label={t('admin.mod.reject.reason')}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={tooShort ? t('admin.business.rejectReasonHint') : undefined}
          hint={tooShort ? undefined : t('admin.business.rejectReasonHint')}
          rows={4}
          maxLength={2000}
          autoFocus
          required
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {t('action.close')}
          </Button>
          <Button
            variant="danger"
            onClick={() => onConfirm(reason.trim())}
            disabled={!valid}
            isLoading={loading}
          >
            {t('action.reject')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function BusinessApplicationDetailModal({
  detail,
  loadingAction,
  saving,
  onClose,
  onApprove,
  onRequestReject,
  onSave,
}: {
  detail: ImporterApplication;
  loadingAction: { id: number; action: 'approve' | 'reject' } | null;
  saving: boolean;
  onClose: () => void;
  onApprove: (id: number) => void;
  onRequestReject: () => void;
  onSave: (id: number, form: EditFormState) => Promise<void>;
}) {
  const approving = loadingAction?.id === detail.id && loadingAction.action === 'approve';
  const rejecting = loadingAction?.id === detail.id && loadingAction.action === 'reject';
  const busy = approving || rejecting || saving;

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<EditFormState>(() => toEditForm(detail));
  const [errors, setErrors] = useState<Partial<Record<keyof EditFormState, string>>>({});

  function startEdit() {
    setForm(toEditForm(detail));
    setErrors({});
    setEditing(true);
  }

  async function save() {
    const required = t('common.fieldRequired');
    const nextErrors: Partial<Record<keyof EditFormState, string>> = {};
    if (!form.companyName.trim()) nextErrors.companyName = required;
    if (!form.taxId.trim()) nextErrors.taxId = required;
    if (!form.notes.trim()) nextErrors.notes = required;
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    await onSave(detail.id, form);
    setEditing(false);
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={t('admin.business.applicationId', { id: String(detail.id) })}
      className="max-w-3xl"
    >
      <div className="space-y-5">
        {!editing && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {t('admin.business.verifyHint')}
          </div>
        )}

        {editing ? (
          <EditImporterApplicationForm form={form} onChange={setForm} errors={errors} />
        ) : (
          <ImporterApplicationSummary detail={detail} />
        )}

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
          {editing ? (
            <>
              <Button variant="ghost" onClick={() => setEditing(false)} disabled={saving}>
                {t('action.cancel')}
              </Button>
              <Button onClick={() => void save()} isLoading={saving} disabled={saving}>
                {t('action.save')}
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={onClose} disabled={busy}>
                {t('action.close')}
              </Button>
              <Button variant="secondary" onClick={startEdit} disabled={busy}>
                {t('action.edit')}
              </Button>
              <Button
                variant="danger"
                isLoading={rejecting}
                disabled={busy}
                onClick={onRequestReject}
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
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

export function BusinessApplicationsView() {
  const table = useServerTable(20);
  const toast = useToast();
  const { markBusinessAppSeen, queueNewDealer } = useSidebarPendingCounts();
  const { data: page, isLoading, isFetching } = useGetImporterApplicationsQuery(table.queryParams);
  const [updateApplication, { isLoading: saving }] = useUpdateImporterApplicationMutation();
  const [approve] = useApproveImporterApplicationMutation();
  const [reject] = useRejectImporterApplicationMutation();
  const [loadingAction, setLoadingAction] = useState<{ id: number; action: 'approve' | 'reject' } | null>(null);
  const [detail, setDetail] = useState<ImporterApplication | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<number | null>(null);
  const [, setSeenTick] = useState(0);
  const seenIds = getSeenBusinessApplicationIds();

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
          <span className="inline-flex flex-wrap items-center gap-1">
            <Badge variant={item.businessType === 'IMPORTER' ? 'blue' : 'gray'}>
              {t(item.businessType === 'IMPORTER' ? 'admin.dealers.businessType.importer' : 'admin.dealers.businessType.showroom')}
            </Badge>
            {item.officialRequested ? (
              <Badge variant="green">{t('admin.business.officialRequested')}</Badge>
            ) : null}
          </span>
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

  async function handleReject(id: number, reason: string) {
    setLoadingAction({ id, action: 'reject' });
    try {
      markBusinessAppSeen(id);
      await reject({ id, reason }).unwrap();
      setRejectTargetId(null);
      setDetail(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleSave(id: number, form: EditFormState) {
    try {
      const saved = await updateApplication({
        id,
        companyName: form.companyName.trim(),
        taxId: form.taxId.trim(),
        website: form.website.trim() || undefined,
        notes: form.notes.trim(),
      }).unwrap();
      setDetail(saved);
      toast.success(t('importer.status.updated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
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
            <IconAction title={t('action.edit')} onClick={() => setDetail(item)}>
              <EditIcon size={16} />
            </IconAction>
            <IconAction title={t('action.approve')} variant="primary" onClick={() => void handleApprove(item.id)} isLoading={loadingAction?.id === item.id && loadingAction.action === 'approve'}>
              <CheckIcon size={16} />
            </IconAction>
            <IconAction title={t('action.reject')} variant="danger" onClick={() => setRejectTargetId(item.id)} isLoading={loadingAction?.id === item.id && loadingAction.action === 'reject'}>
              <XCircleIcon size={16} />
            </IconAction>
          </div>
        )}
      />

      {detail && (
        <BusinessApplicationDetailModal
          detail={detail}
          loadingAction={loadingAction}
          saving={saving}
          onClose={() => setDetail(null)}
          onApprove={(id) => void handleApprove(id)}
          onRequestReject={() => setRejectTargetId(detail.id)}
          onSave={handleSave}
        />
      )}

      {rejectTargetId !== null && (
        <RejectApplicationModal
          loading={loadingAction?.id === rejectTargetId && loadingAction.action === 'reject'}
          onClose={() => setRejectTargetId(null)}
          onConfirm={(reason) => void handleReject(rejectTargetId, reason)}
        />
      )}
    </div>
  );
}
