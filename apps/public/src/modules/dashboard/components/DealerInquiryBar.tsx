'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { DropdownMenu, useConfirm, useToast } from '@cars/ui/overlays';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { INQUIRY_DEALER_STATUSES } from '@cars/types';
import type { Inquiry, InquiryDealerStatus, ReplyTemplate } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';
import { canManage, useDealerRole } from '../hooks/useDealerRole';

interface Props {
  inquiry: Inquiry;
  templates: ReplyTemplate[];
  onUpdated: (inquiry: Inquiry) => void;
  onInsertTemplate: (body: string) => void;
}

/**
 * The salon's own side of one conversation: stage, private note (saved when the field is left),
 * and quick replies. "Sold" offers — never forces — marking the listing sold too.
 */
export function DealerInquiryBar({ inquiry, templates, onUpdated, onInsertTemplate }: Props) {
  const { t } = useI18n();
  const T = t as (key: string, params?: Record<string, string>) => string;
  const confirm = useConfirm();
  const toast = useToast();
  const [note, setNote] = useState(inquiry.dealerNote ?? '');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const lastSaved = useRef(inquiry.dealerNote ?? '');
  const role = useDealerRole();

  useEffect(() => {
    setNote(inquiry.dealerNote ?? '');
    lastSaved.current = inquiry.dealerNote ?? '';
    setSaved(false);
  }, [inquiry.id, inquiry.dealerNote]);

  async function save(data: { dealerStatus?: InquiryDealerStatus; dealerNote?: string }) {
    setBusy(true);
    try {
      const updated = await dashboardApi.updateInquiry(inquiry.id, data);
      onUpdated(updated);
      return true;
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function changeStage(next: InquiryDealerStatus) {
    if (!(await save({ dealerStatus: next }))) return;
    if (next !== 'SOLD') return;
    const yes = await confirm({
      title: t('dash.inq.markCarSoldTitle'),
      message: t('dash.inq.markCarSoldMessage'),
      confirmLabel: t('dash.inq.markCarSoldYes'),
      cancelLabel: t('action.cancel'),
    });
    if (!yes) return;
    try {
      await dashboardApi.markSold(inquiry.carId);
      toast.success(t('toast.listing.sold'));
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function saveNote() {
    if (note.trim() === lastSaved.current.trim()) return;
    if (await save({ dealerNote: note })) {
      lastSaved.current = note;
      setSaved(true);
    }
  }

  return (
    <div className="grid gap-3 border-b border-gray-100 bg-gray-50/60 px-4 py-3 sm:grid-cols-[12rem_minmax(0,1fr)_auto]" data-testid="dealer-inquiry-bar">
      <label className="flex flex-col gap-1 text-xs font-medium text-gray-600">
        {t('dash.inq.stage')}
        <select
          value={inquiry.dealerStatus ?? 'NEW'}
          disabled={busy}
          onChange={(e) => void changeStage(e.target.value as InquiryDealerStatus)}
          className="h-9 rounded-lg border border-gray-200 bg-white px-2 text-sm text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
        >
          {INQUIRY_DEALER_STATUSES.map((s) => (
            <option key={s} value={s}>{T(`inquiry.dealerStatus.${s}`)}</option>
          ))}
        </select>
      </label>
      <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-gray-600">
        <span className="flex items-center justify-between gap-2">
          <span>{t('dash.inq.note')} <span className="font-normal text-gray-400">· {t('dash.inq.notePrivate')}</span></span>
          {saved && <span className="font-normal text-green-600" role="status">{t('dash.inq.noteSaved')}</span>}
        </span>
        <textarea
          value={note}
          maxLength={2000}
          rows={1}
          placeholder={t('dash.inq.notePlaceholder')}
          onChange={(e) => { setNote(e.target.value); setSaved(false); }}
          onBlur={() => void saveNote()}
          className="min-h-9 resize-y rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
        />
      </label>
      <div className="flex items-end">
        <DropdownMenu
          trigger={<span className="text-sm font-medium">{t('dash.inq.insertTemplate')}</span>}
          ariaLabel={t('dash.inq.insertTemplate')}
          align="right"
          triggerClassName="flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-gray-700 shadow-sm hover:bg-gray-50"
          menuClassName="min-w-56"
          items={[
            ...templates.map((tpl) => ({ key: `tpl-${tpl.id}`, label: tpl.title, onClick: () => onInsertTemplate(tpl.body) })),
            ...(templates.length === 0 ? [{ key: 'none', label: t('dash.inq.noTemplates'), onClick: () => undefined, disabled: true }] : []),
          ]}
        />
        {canManage(role) && (
          <Link href="/dashboard/inquiries/templates" className="ml-2 self-center text-xs font-medium text-primary-600 hover:underline">
            {t('dash.inq.manageTemplates')}
          </Link>
        )}
      </div>
    </div>
  );
}
