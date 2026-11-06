'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useConfirm, useToast } from '@cars/ui/overlays';
import { Alert, Button, Input, ListingRowsSkeleton } from '@/design-system';
import { EditIcon, PlusIcon, TrashIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import type { ReplyTemplate } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';

const SAMPLES = ['available', 'address', 'credit'] as const;
const MAX = 20;

/** /dashboard/inquiries/templates — the salon's quick replies. */
export function ReplyTemplatesView() {
  const { t } = useI18n();
  const T = t as (key: string, params?: Record<string, string>) => string;
  const confirm = useConfirm();
  const toast = useToast();
  const [items, setItems] = useState<ReplyTemplate[] | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<ReplyTemplate | 'new' | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dashboardApi.getReplyTemplates()
      .then(setItems)
      .catch((err: unknown) => setError(getApiErrorMessage(err, t('common.error'), t)));
  }, [t]);

  function open(tpl: ReplyTemplate | 'new', preset?: { title: string; body: string }) {
    setEditing(tpl);
    setTitle(preset?.title ?? (tpl === 'new' ? '' : tpl.title));
    setBody(preset?.body ?? (tpl === 'new' ? '' : tpl.body));
  }

  async function save() {
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    try {
      const data = { title: title.trim(), body: body.trim() };
      if (editing === 'new') {
        const created = await dashboardApi.createReplyTemplate(data);
        setItems((prev) => [...(prev ?? []), created]);
      } else if (editing) {
        const updated = await dashboardApi.updateReplyTemplate(editing.id, data);
        setItems((prev) => (prev ?? []).map((x) => (x.id === updated.id ? updated : x)));
      }
      setEditing(null);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setSaving(false);
    }
  }

  async function remove(tpl: ReplyTemplate) {
    const ok = await confirm({
      title: t('dash.tpl.delete'),
      message: T('dash.tpl.deleteConfirm', { title: tpl.title }),
      confirmLabel: t('dash.tpl.delete'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await dashboardApi.deleteReplyTemplate(tpl.id);
      setItems((prev) => (prev ?? []).filter((x) => x.id !== tpl.id));
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  const count = items?.length ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <nav className="text-sm text-gray-500" aria-label={t('nav.breadcrumb')}>
        <Link href="/dashboard/inquiries" className="hover:text-primary-600 hover:underline">{t('dash.inquiries')}</Link>
        <span aria-hidden className="mx-1.5 text-gray-300">/</span>
        <span className="font-medium text-gray-700">{t('dash.tpl.title')}</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('dash.tpl.title')}</h1>
          <p className="mt-1 max-w-xl text-sm text-gray-500">{t('dash.tpl.intro')}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm tabular-nums text-gray-500">{T('dash.tpl.count', { count: String(count) })}</span>
          <Button leftIcon={<PlusIcon size={16} />} disabled={count >= MAX || items === null} onClick={() => open('new')}>
            {t('dash.tpl.add')}
          </Button>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {editing && (
        <section className="space-y-3 rounded-xl border border-primary-200 bg-white p-4 shadow-card" data-testid="template-editor">
          <Input label={t('dash.tpl.titleLabel')} value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} />
          <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
            {t('dash.tpl.bodyLabel')}
            <textarea
              value={body}
              maxLength={1000}
              rows={4}
              onChange={(e) => setBody(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-normal text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>{t('action.cancel')}</Button>
            <Button onClick={() => void save()} isLoading={saving} disabled={!title.trim() || !body.trim()}>{t('dash.tpl.save')}</Button>
          </div>
        </section>
      )}

      {items === null && !error ? (
        <ListingRowsSkeleton rows={3} />
      ) : items && items.length === 0 ? (
        <section className="rounded-xl border border-dashed border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">{t('dash.tpl.empty')} {t('dash.tpl.samples')}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SAMPLES.map((s) => (
              <Button
                key={s}
                size="sm"
                variant="secondary"
                onClick={() => open('new', { title: T(`dash.tpl.sample.${s}.title`), body: T(`dash.tpl.sample.${s}.body`) })}
              >
                {T(`dash.tpl.sample.${s}.title`)}
              </Button>
            ))}
          </div>
        </section>
      ) : (
        <ul className="divide-y divide-gray-50 rounded-xl border border-gray-100 bg-white shadow-card">
          {(items ?? []).map((tpl) => (
            <li key={tpl.id} className="flex items-start gap-3 p-4" data-testid={`template-${tpl.id}`}>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-900">{tpl.title}</p>
                <p className="mt-0.5 whitespace-pre-line text-sm text-gray-600">{tpl.body}</p>
              </div>
              <Button size="sm" variant="ghost" aria-label={`${t('dash.tpl.edit')}: ${tpl.title}`} onClick={() => open(tpl)}>
                <EditIcon size={16} />
              </Button>
              <Button size="sm" variant="ghost" aria-label={`${t('dash.tpl.delete')}: ${tpl.title}`} onClick={() => void remove(tpl)}>
                <TrashIcon size={16} />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
