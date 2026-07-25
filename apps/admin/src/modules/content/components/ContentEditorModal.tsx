'use client';

import { useEffect, useState } from 'react';
import type { ContentPageDto } from '@cars/types';
import type { InfoPageContent } from '@cars/shared/info';
import {
  useGetContentRevisionsQuery,
  usePublishContentPageMutation,
  useRestoreContentRevisionMutation,
  useSaveContentPageMutation,
  useUnpublishContentPageMutation,
} from '@/services/endpoints/content/contentApi';
import { Button, Input, Badge, PageLoader } from '@cars/ui/components';
import { Modal, useConfirm, useToast } from '@cars/ui/overlays';
import { ContentBodyEditor } from './ContentBodyEditor';
import { t } from '@/shared/utils/t';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { formatShortDate } from '@cars/shared';

interface ContentEditorModalProps {
  page: ContentPageDto | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ContentEditorModal({ page, onClose, onSaved }: ContentEditorModalProps) {
  const [content, setContent] = useState<InfoPageContent | null>(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [saveContent, { isLoading: saving }] = useSaveContentPageMutation();
  const [publishContent, { isLoading: publishing }] = usePublishContentPageMutation();
  const [unpublishContent, { isLoading: unpublishing }] = useUnpublishContentPageMutation();
  const [restoreRevision, { isLoading: restoring }] = useRestoreContentRevisionMutation();
  const { data: revisions, isLoading: revisionsLoading } = useGetContentRevisionsQuery(page?.id ?? 0, {
    skip: !page?.id,
  });
  const confirm = useConfirm();
  const toast = useToast();

  useEffect(() => {
    if (page) setContent(structuredClone(page.content));
  }, [page]);

  if (!page || !content) return null;

  async function handleSave() {
    try {
      await saveContent({
        pageId: page!.pageId,
        locale: page!.locale,
        content: content!,
        revisionNote: revisionNote || t('admin.content.savedDraft'),
      }).unwrap();
      toast.success(t('admin.content.saved'));
      setRevisionNote('');
      onSaved();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handlePublish() {
    await handleSave();
    try {
      await publishContent(page!.id).unwrap();
      toast.success(t('admin.content.published'));
      onSaved();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleUnpublish() {
    const ok = await confirm({
      title: t('admin.content.unpublish'),
      message: t('admin.content.unpublishConfirm'),
      confirmLabel: t('admin.content.unpublish'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await unpublishContent(page!.id).unwrap();
      toast.success(t('admin.content.unpublished'));
      onSaved();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleRestore(revisionId: number) {
    const ok = await confirm({
      title: t('admin.content.restore'),
      message: t('admin.content.restoreConfirm'),
      confirmLabel: t('admin.content.restore'),
      cancelLabel: t('action.cancel'),
    });
    if (!ok) return;
    try {
      const updated = await restoreRevision({ id: page!.id, revisionId }).unwrap();
      setContent(structuredClone(updated.content));
      toast.success(t('admin.content.restored'));
      onSaved();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  return (
    <Modal
      open={!!page}
      onClose={onClose}
      title={`${t('admin.content.edit')} — ${page.pageId} (${page.locale.toUpperCase()})`}
      className="max-w-5xl"
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          <div className="flex items-center gap-2">
            <Badge color={page.status === 'PUBLISHED' ? 'green' : 'orange'}>
              {page.status === 'PUBLISHED' ? t('admin.content.statusPublished') : t('admin.content.statusDraft')}
            </Badge>
            <span className="text-xs text-gray-400">
              {t('admin.content.updated')}: {formatShortDate(page.updatedAt)}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-gray-500">{t('admin.content.seoTitle')}</span>
              <Input
                value={content.meta.title}
                onChange={(e) => setContent({ ...content, meta: { ...content.meta, title: e.target.value } })}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-gray-500">{t('admin.content.seoDescription')}</span>
              <Input
                value={content.meta.description}
                onChange={(e) => setContent({ ...content, meta: { ...content.meta, description: e.target.value } })}
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-gray-500">{t('admin.content.heroTitle')}</span>
              <Input
                value={content.hero.title}
                onChange={(e) => setContent({ ...content, hero: { ...content.hero, title: e.target.value } })}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-gray-500">{t('admin.content.heroSubtitle')}</span>
              <Input
                value={content.hero.subtitle ?? ''}
                onChange={(e) => setContent({ ...content, hero: { ...content.hero, subtitle: e.target.value } })}
              />
            </label>
          </div>

          {'lastUpdated' in content.hero && (
            <label className="block space-y-1">
              <span className="text-xs font-medium text-gray-500">{t('admin.content.lastUpdated')}</span>
              <Input
                value={content.hero.lastUpdated ?? ''}
                onChange={(e) => setContent({ ...content, hero: { ...content.hero, lastUpdated: e.target.value } })}
              />
            </label>
          )}

          <ContentBodyEditor content={content} onChange={setContent} />

          <label className="block space-y-1">
            <span className="text-xs font-medium text-gray-500">{t('admin.content.revisionNote')}</span>
            <Input value={revisionNote} onChange={(e) => setRevisionNote(e.target.value)} />
          </label>
        </div>

        <aside className="space-y-3 border-l border-gray-100 pl-4">
          <h3 className="text-sm font-semibold text-gray-900">{t('admin.content.revisions')}</h3>
          {revisionsLoading ? (
            <PageLoader text={t('admin.loading')} />
          ) : (
            <ul className="space-y-2 max-h-64 overflow-y-auto">
              {(revisions ?? []).map((rev) => (
                <li key={rev.id} className="rounded border border-gray-100 p-2 text-xs">
                  <div className="font-medium text-gray-700">#{rev.id}</div>
                  <div className="text-gray-500">{formatShortDate(rev.createdAt)}</div>
                  {rev.revisionNote && <div className="text-gray-600">{rev.revisionNote}</div>}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="mt-1"
                    disabled={restoring}
                    onClick={() => handleRestore(rev.id)}
                  >
                    {t('admin.content.restore')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
        <Button variant="ghost" onClick={onClose}>{t('action.cancel')}</Button>
        {page.status === 'PUBLISHED' ? (
          <Button variant="secondary" onClick={handleUnpublish} disabled={unpublishing}>
            {t('admin.content.unpublish')}
          </Button>
        ) : null}
        <Button variant="secondary" onClick={handleSave} disabled={saving}>
          {t('admin.content.saveDraft')}
        </Button>
        <Button onClick={handlePublish} disabled={publishing || saving}>
          {t('admin.content.publish')}
        </Button>
      </div>
    </Modal>
  );
}
