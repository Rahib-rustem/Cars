'use client';

import { useEffect, useState } from 'react';
import type { ContentPageDto } from '@cars/types';
import type { InfoPageContent, InfoPageId } from '@cars/shared/info';
import { getInfoPageContent } from '@cars/shared/info';
import type { Locale } from '@cars/shared/i18n';
import {
  useDeleteContentPageMutation,
  useGetContentRevisionsQuery,
  usePublishContentPageMutation,
  useRestoreContentRevisionMutation,
  useSaveContentPageMutation,
  useUnpublishContentPageMutation,
} from '@/services/endpoints/content/contentApi';
import { Button, Input, Badge, PageLoader } from '@cars/ui/components';
import { useConfirm, useToast } from '@cars/ui/overlays';
import { ContentBodyEditor } from './ContentBodyEditor';
import { TrashIcon } from '@cars/ui/icons';
import { t } from '@/shared/utils/t';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { formatShortDate } from '@cars/shared';
import { PermissionGate } from '@/shared/components/PermissionGate';
import { usePermissions } from '@/shared/hooks/usePermissions';

interface ContentLocaleEditorProps {
  pageId: InfoPageId;
  pageLabel: string;
  locale: Locale;
  page: ContentPageDto | null;
  publicPath: string;
  ensuring?: boolean;
  onChanged: () => void;
}

export function ContentLocaleEditor({
  pageId,
  pageLabel,
  locale,
  page,
  publicPath,
  ensuring = false,
  onChanged,
}: ContentLocaleEditorProps) {
  const { hasPermission } = usePermissions();
  const canManage = hasPermission('content.manage');
  const template = getInfoPageContent(locale, pageId);
  const [content, setContent] = useState<InfoPageContent>(page?.content ?? structuredClone(template));
  const [revisionNote, setRevisionNote] = useState('');
  const [saveContent, { isLoading: saving }] = useSaveContentPageMutation();
  const [publishContent, { isLoading: publishing }] = usePublishContentPageMutation();
  const [unpublishContent, { isLoading: unpublishing }] = useUnpublishContentPageMutation();
  const [deleteContent, { isLoading: deleting }] = useDeleteContentPageMutation();
  const [restoreRevision, { isLoading: restoring }] = useRestoreContentRevisionMutation();
  const { data: revisions, isLoading: revisionsLoading } = useGetContentRevisionsQuery(page?.id ?? 0, {
    skip: !page?.id,
  });
  const confirm = useConfirm();
  const toast = useToast();

  const localeUpper = locale.toUpperCase();
  const named = { pageName: pageLabel, locale: localeUpper };

  useEffect(() => {
    setContent(page?.content ?? structuredClone(template));
    setRevisionNote('');
  }, [page, locale, pageId, template]);

  const publicUrl = `${import.meta.env.VITE_PUBLIC_SITE_URL ?? 'http://localhost:3000'}${publicPath}`;

  async function handleCreate() {
    try {
      await saveContent({
        pageId,
        locale,
        content: structuredClone(template),
        revisionNote: t('admin.content.created'),
      }).unwrap();
      toast.success(t('admin.content.createdNamed', named));
      onChanged();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleSave() {
    try {
      const saved = await saveContent({
        pageId,
        locale,
        content,
        revisionNote: revisionNote || t('admin.content.savedDraft'),
      }).unwrap();
      toast.success(t('admin.content.saved'));
      setRevisionNote('');
      onChanged();
      return saved;
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
      return null;
    }
  }

  async function handlePublish() {
    const saved = await handleSave();
    if (!saved) return;
    try {
      await publishContent(saved.id).unwrap();
      toast.success(t('admin.content.publishedLive'));
      onChanged();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleUnpublish() {
    if (!page) return;
    const ok = await confirm({
      title: t('admin.content.unpublish'),
      message: t('admin.content.unpublishConfirmNamed', named),
      confirmLabel: t('admin.content.unpublish'),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await unpublishContent(page.id).unwrap();
      toast.success(t('admin.content.unpublished'));
      onChanged();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleDelete() {
    if (!page) return;
    const ok = await confirm({
      title: t('admin.content.deleteLocale', named),
      message: t('admin.content.deleteConfirmNamed', named),
      confirmLabel: t('admin.content.deleteLocale', named),
      cancelLabel: t('action.cancel'),
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await deleteContent(page.id).unwrap();
      toast.success(t('admin.content.deletedNamed', named));
      onChanged();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleRestore(revisionId: number) {
    if (!page) return;
    const ok = await confirm({
      title: t('admin.content.restore'),
      message: t('admin.content.restoreConfirm'),
      confirmLabel: t('admin.content.restore'),
      cancelLabel: t('action.cancel'),
    });
    if (!ok) return;
    try {
      const updated = await restoreRevision({ id: page.id, revisionId }).unwrap();
      setContent(structuredClone(updated.content));
      toast.success(t('admin.content.restored'));
      onChanged();
    } catch (err) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  if (ensuring) {
    return <PageLoader text={t('admin.content.provisioning')} />;
  }

  if (!page) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-8 text-center space-y-3">
        <p className="text-sm font-medium text-gray-700">
          {t('admin.content.localeMissingNamed', named)}
        </p>
        <p className="text-xs text-gray-500">{t('admin.content.createExplain')}</p>
        <PermissionGate permission="content.manage">
          <Button className="mt-2" onClick={handleCreate}>
            {t('admin.content.createLocaleNamed', named)}
          </Button>
        </PermissionGate>
        {!canManage && (
          <p className="text-xs text-orange-600">{t('admin.content.manageRequired')}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Badge color={page.status === 'PUBLISHED' ? 'green' : 'orange'}>
          {page.status === 'PUBLISHED' ? t('admin.content.statusPublished') : t('admin.content.statusDraft')}
        </Badge>
        <span className="text-xs text-gray-400">
          {t('admin.content.updated')}: {formatShortDate(page.updatedAt)}
        </span>
        <a
          href={publicUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-primary-600 hover:underline"
        >
          {t('admin.content.preview')} →
        </a>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-gray-500">SEO title</span>
          <Input
            value={content.meta.title}
            onChange={(e) => setContent({ ...content, meta: { ...content.meta, title: e.target.value } })}
            disabled={!canManage}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-gray-500">SEO description</span>
          <Input
            value={content.meta.description}
            onChange={(e) => setContent({ ...content, meta: { ...content.meta, description: e.target.value } })}
            disabled={!canManage}
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-gray-500">{t('admin.content.heroTitle')}</span>
          <Input
            value={content.hero.title}
            onChange={(e) => setContent({ ...content, hero: { ...content.hero, title: e.target.value } })}
            disabled={!canManage}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-gray-500">{t('admin.content.heroSubtitle')}</span>
          <Input
            value={content.hero.subtitle ?? ''}
            onChange={(e) => setContent({ ...content, hero: { ...content.hero, subtitle: e.target.value } })}
            disabled={!canManage}
          />
        </label>
      </div>

      {'lastUpdated' in content.hero && (
        <label className="block space-y-1">
          <span className="text-xs font-medium text-gray-500">{t('admin.content.lastUpdated')}</span>
          <Input
            value={content.hero.lastUpdated ?? ''}
            onChange={(e) => setContent({ ...content, hero: { ...content.hero, lastUpdated: e.target.value } })}
            disabled={!canManage}
          />
        </label>
      )}

      <div className={!canManage ? 'pointer-events-none opacity-75' : undefined}>
        <ContentBodyEditor content={content} onChange={setContent} />
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-medium text-gray-500">{t('admin.content.revisionNote')}</span>
        <Input
          value={revisionNote}
          onChange={(e) => setRevisionNote(e.target.value)}
          disabled={!canManage}
        />
      </label>

      <PermissionGate permission="content.manage">
        <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
          {page.status === 'PUBLISHED' && (
            <Button variant="secondary" onClick={handleUnpublish} disabled={unpublishing}>
              {t('admin.content.unpublish')}
            </Button>
          )}
          <Button variant="secondary" onClick={handleSave} disabled={saving}>
            {t('admin.content.saveDraft')}
          </Button>
          <Button onClick={handlePublish} disabled={publishing || saving}>
            {t('admin.content.publish')}
          </Button>
          <Button variant="ghost" onClick={handleDelete} disabled={deleting} className="text-red-600">
            <TrashIcon size={14} className="mr-1" />
            {t('admin.content.deleteLocale', named)}
          </Button>
        </div>
      </PermissionGate>

      {page.id > 0 && (
        <div className="rounded-lg border border-gray-100 p-4">
          <h3 className="text-sm font-semibold text-gray-900">{t('admin.content.revisions')}</h3>
          {revisionsLoading ? (
            <PageLoader text={t('admin.loading')} className="py-4" />
          ) : (
            <ul className="mt-3 space-y-2 max-h-48 overflow-y-auto">
              {(revisions ?? []).map((rev) => (
                <li key={rev.id} className="flex items-center justify-between rounded border border-gray-50 px-3 py-2 text-xs">
                  <div>
                    <span className="font-medium">#{rev.id}</span>
                    <span className="ml-2 text-gray-500">{formatShortDate(rev.createdAt)}</span>
                    {rev.revisionNote && <span className="ml-2 text-gray-600">— {rev.revisionNote}</span>}
                  </div>
                  <PermissionGate permission="content.manage">
                    <Button size="sm" variant="ghost" disabled={restoring} onClick={() => handleRestore(rev.id)}>
                      {t('admin.content.restore')}
                    </Button>
                  </PermissionGate>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
