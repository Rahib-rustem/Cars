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
  onUpdated: (inquiry: Inquiry) => void;
}

/**
 * The salon's own side of one conversation, under the buyer header: stage and private note
 * (saved when the field is left). "Sold" offers — never forces — marking the listing sold too.
 * Desktop: stage and note side by side. Phone: stage + a "Note" toggle on one line; the note
 * field opens on tap (or stays open when a note exists) so the chat keeps its room.
 */
export function DealerInquiryBar({ inquiry, onUpdated }: Props) {
  const { t } = useI18n();
  const T = t as (key: string, params?: Record<string, string>) => string;
  const confirm = useConfirm();
  const toast = useToast();
  const [note, setNote] = useState(inquiry.dealerNote ?? '');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [noteOpen, setNoteOpen] = useState(Boolean(inquiry.dealerNote));
  const lastSaved = useRef(inquiry.dealerNote ?? '');

  // Reset only when another conversation is opened. The parent hands our own saved note back
  // (onUpdated → dealerNote) — resetting on that cleared "Saved" the moment it appeared.
  useEffect(() => {
    setNote(inquiry.dealerNote ?? '');
    lastSaved.current = inquiry.dealerNote ?? '';
    setSaved(false);
    setNoteOpen(Boolean(inquiry.dealerNote));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, [inquiry.id]);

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
    <div
      className="shrink-0 border-b border-gray-100 bg-gray-50/60 px-3 py-2.5 sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-3 sm:px-4"
      data-testid="dealer-inquiry-bar"
    >
      <div className="flex items-end gap-2 sm:block">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium text-gray-600">
          {t('dash.inq.stage')}
          <select
            value={inquiry.dealerStatus ?? 'NEW'}
            disabled={busy}
            onChange={(e) => void changeStage(e.target.value as InquiryDealerStatus)}
            className="h-10 w-full rounded-lg border border-gray-200 bg-white px-2 text-sm text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
          >
            {INQUIRY_DEALER_STATUSES.map((s) => (
              <option key={s} value={s}>{T(`inquiry.dealerStatus.${s}`)}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          aria-expanded={noteOpen}
          onClick={() => setNoteOpen((v) => !v)}
          className="h-10 shrink-0 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 sm:hidden"
        >
          {note.trim() ? t('dash.inq.note') + ' ✓' : t('dash.inq.addNote')}
        </button>
      </div>
      <label className={`mt-2 min-w-0 flex-col gap-1 text-xs font-medium text-gray-600 sm:mt-0 sm:flex ${noteOpen ? 'flex' : 'hidden'}`}>
        <span className="flex items-center justify-between gap-2">
          <span className="truncate">{t('dash.inq.note')} <span className="font-normal text-gray-400">· {t('dash.inq.notePrivate')}</span></span>
          {saved && <span className="shrink-0 font-normal text-green-600" role="status">{t('dash.inq.noteSaved')}</span>}
        </span>
        <textarea
          value={note}
          maxLength={2000}
          rows={2}
          placeholder={t('dash.inq.notePlaceholder')}
          onChange={(e) => { setNote(e.target.value); setSaved(false); }}
          onBlur={() => void saveNote()}
          className="min-h-10 resize-y rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-sm leading-snug text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
        />
      </label>
    </div>
  );
}

/** Quick replies right above the composer — a template is inserted into the message, never sent. */
export function DealerTemplateBar({
  templates,
  onInsertTemplate,
}: {
  templates: ReplyTemplate[];
  onInsertTemplate: (body: string) => void;
}) {
  const { t } = useI18n();
  const role = useDealerRole();
  return (
    <div className="flex shrink-0 items-center gap-3 border-t border-gray-100 px-3 pt-2 sm:px-4" data-testid="dealer-template-bar">
      <DropdownMenu
        trigger={<span className="text-sm font-medium">{t('dash.inq.insertTemplate')}</span>}
        ariaLabel={t('dash.inq.insertTemplate')}
        align="left"
        triggerClassName="flex h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-gray-700 shadow-sm hover:bg-gray-50"
        menuClassName="min-w-56"
        items={[
          ...templates.map((tpl) => ({ key: `tpl-${tpl.id}`, label: tpl.title, onClick: () => onInsertTemplate(tpl.body) })),
          ...(templates.length === 0 ? [{ key: 'none', label: t('dash.inq.noTemplates'), onClick: () => undefined, disabled: true }] : []),
        ]}
      />
      {canManage(role) && (
        <Link href="/dashboard/inquiries/templates" className="text-xs font-medium text-primary-600 hover:underline">
          {t('dash.inq.manageTemplates')}
        </Link>
      )}
    </div>
  );
}
