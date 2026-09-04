import { useEffect, useMemo, useState } from 'react';
import {
  useGetBusinessApplicationsQuery,
  useUpdateBusinessApplicationMutation,
  useApproveBusinessApplicationMutation,
  useRejectBusinessApplicationMutation,
} from '@/services/endpoints/dealers/dealersApi';
import type { BusinessApplication } from '@cars/types';
import { Badge, Button, Input, Textarea } from '@cars/ui/components';
import { Checkbox, DataTable, type DataTableColumn } from '@cars/ui/data-table';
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
import { BusinessApplicationSummary } from '../components/BusinessApplicationSummary';

const REJECT_REASON_MIN = 10;

interface EditFormState {
  companyName: string;
  taxId: string;
  website: string;
  notes: string;
}

function toEditForm(detail: BusinessApplication): EditFormState {
  return {
    companyName: detail.companyName,
    taxId: detail.taxId ?? '',
    website: detail.website ?? '',
    notes: detail.notes ?? '',
  };
}

function EditBusinessApplicationForm({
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
          label={t('business.companyName')}
          value={form.companyName}
          onChange={(e) => onChange({ ...form, companyName: e.target.value })}
          error={errors.companyName}
          required
        />
        <Input
          label={t('business.taxId')}
          value={form.taxId}
          onChange={(e) => onChange({ ...form, taxId: e.target.value })}
          error={errors.taxId}
          required
        />
        <Input
          label={t('business.website')}
          value={form.website}
          onChange={(e) => onChange({ ...form, website: e.target.value })}
          error={errors.website}
        />
      </div>
      <Textarea
        label={t('business.notes')}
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
  reviewable,
  onClose,
  onApprove,
  onRequestReject,
  onSave,
}: {
  detail: BusinessApplication;
  loadingAction: { id: number; action: 'approve' | 'reject' } | null;
  saving: boolean;
  /** Only a PENDING application can be edited / approved / rejected. */
  reviewable: boolean;
  onClose: () => void;
  onApprove: (id: number, publish: boolean) => void;
  onRequestReject: () => void;
  onSave: (id: number, form: EditFormState) => Promise<void>;
}) {
  const approving = loadingAction?.id === detail.id && loadingAction.action === 'approve';
  const rejecting = loadingAction?.id === detail.id && loadingAction.action === 'reject';
  const busy = approving || rejecting || saving;

  const [publishNow, setPublishNow] = useState(false);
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
        {!editing && reviewable && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {t('admin.business.verifyHint')} {t('admin.business.approveGoesLive')}
          </div>
        )}

        {!editing && reviewable && (
          <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
            <Checkbox
              checked={publishNow}
              onChange={(e) => setPublishNow(e.target.checked)}
              label={t('admin.business.publishNowCheckbox')}
              disabled={busy}
            />
            <p className="mt-1 pl-6 text-xs text-gray-500">{t('admin.business.publishNowHint')}</p>
          </div>
        )}

        {editing ? (
          <EditBusinessApplicationForm form={form} onChange={setForm} errors={errors} />
        ) : (
          <BusinessApplicationSummary detail={detail} />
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
              {reviewable && (
                <>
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
                    onClick={() => onApprove(detail.id, publishNow)}
                  >
                    {t('action.approve')}
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

const STATUS_TABS = ['PENDING', 'APPROVED', 'REJECTED'] as const;
type StatusTab = (typeof STATUS_TABS)[number];

export function BusinessApplicationsView() {
  const table = useServerTable(20);
  const toast = useToast();
  const [status, setStatus] = useState<StatusTab>('PENDING');
  const { markBusinessAppSeen, queueNewDealer } = useSidebarPendingCounts();
  const { data: page, isLoading, isFetching } = useGetBusinessApplicationsQuery({ ...table.queryParams, status });
  const [updateApplication, { isLoading: saving }] = useUpdateBusinessApplicationMutation();
  const [approve] = useApproveBusinessApplicationMutation();
  const [reject] = useRejectBusinessApplicationMutation();
  const [loadingAction, setLoadingAction] = useState<{ id: number; action: 'approve' | 'reject' } | null>(null);
  const [detail, setDetail] = useState<BusinessApplication | null>(null);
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

  const columns = useMemo<DataTableColumn<BusinessApplication>[]>(
    () => [
      {
        key: 'companyName',
        label: t('business.companyName'),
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
        label: t('business.taxId'),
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
            <Badge variant="gray">{t('business.type.showroom')}</Badge>
            <Badge variant={item.officialRequested ? 'green' : 'gray'}>
              {t(item.officialRequested ? 'admin.business.role.distributor' : 'admin.business.role.diler')}
            </Badge>
          </span>
        ),
      },
      {
        key: 'whatsapp',
        label: t('business.whatsapp'),
        render: (item) => item.whatsapp || '—',
      },
      {
        key: 'createdAt',
        label: t('admin.business.submittedAt'),
        render: (item) => formatShortDate(item.createdAt),
      },
    ],
    [seenIds],
  );

  async function handleApprove(id: number, publish = false) {
    setLoadingAction({ id, action: 'approve' });
    try {
      markBusinessAppSeen(id);
      const saved = await approve(publish ? { id, publish } : id).unwrap();
      if (saved.dealerId != null) queueNewDealer(saved.dealerId, saved.businessType);
      toast.success(t('business.toast.approved'));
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
      toast.success(t('business.toast.updated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('common.error'), t));
    }
  }

  const statusLabel: Record<StatusTab, string> = {
    PENDING: t('status.pending'),
    APPROVED: t('status.active'),
    REJECTED: t('status.rejected'),
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">{t('admin.business.title')}</h1>

      <div className="flex flex-wrap gap-2">
        <span className="rounded-full bg-primary-50 px-3 py-1 text-sm font-semibold text-primary-700">
          {t('business.type.showroom')}
        </span>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-gray-200">
        {STATUS_TABS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => { setStatus(s); table.setPage(0); }}
            className={
              s === status
                ? 'border-b-2 border-primary-600 px-4 py-2 text-sm font-semibold text-primary-700'
                : 'px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-800'
            }
          >
            {statusLabel[s]}
          </button>
        ))}
      </div>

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
            {status === 'PENDING' && (
              <>
                <IconAction title={t('action.edit')} onClick={() => setDetail(item)}>
                  <EditIcon size={16} />
                </IconAction>
                <IconAction title={t('action.approve')} variant="primary" onClick={() => void handleApprove(item.id)} isLoading={loadingAction?.id === item.id && loadingAction.action === 'approve'}>
                  <CheckIcon size={16} />
                </IconAction>
                <IconAction title={t('action.reject')} variant="danger" onClick={() => setRejectTargetId(item.id)} isLoading={loadingAction?.id === item.id && loadingAction.action === 'reject'}>
                  <XCircleIcon size={16} />
                </IconAction>
              </>
            )}
          </div>
        )}
      />

      {detail && (
        <BusinessApplicationDetailModal
          detail={detail}
          loadingAction={loadingAction}
          saving={saving}
          reviewable={status === 'PENDING'}
          onClose={() => setDetail(null)}
          onApprove={(id, publish) => void handleApprove(id, publish)}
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
