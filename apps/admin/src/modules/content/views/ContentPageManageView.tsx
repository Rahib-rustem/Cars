'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, NavLink, useParams } from 'react-router-dom';
import {
  useEnsureAllContentPagesMutation,
  useEnsureContentPageMutation,
  useGetContentPagesQuery,
} from '@/services/endpoints/content/contentApi';
import type { ContentPageDto } from '@cars/types';
import {
  CONTENT_NAV_ITEMS,
  findContentNavItem,
} from '@/shared/config/contentNav';
import type { InfoPageId } from '@cars/shared/info';
import type { Locale } from '@cars/shared/i18n';
import { Badge, Button, PageLoader } from '@cars/ui/components';
import { ContentLocaleEditor } from '../components/ContentLocaleEditor';
import { t } from '@/shared/utils/t';
import { usePermissions, useAuth } from '@/shared/hooks/usePermissions';

const LOCALES: Locale[] = ['az', 'en', 'ru'];

export function ContentPageManageView() {
  const { pageId = '' } = useParams<{ pageId: string }>();
  const navItem = findContentNavItem(pageId);
  const [activeLocale, setActiveLocale] = useState<Locale>('az');
  const { data: pages, isLoading, refetch } = useGetContentPagesQuery();
  const { hasPermission } = usePermissions();
  const { isSuperAdmin } = useAuth();
  const canManage = isSuperAdmin || hasPermission('content.manage');
  const [ensurePage] = useEnsureContentPageMutation();
  const [ensureAll] = useEnsureAllContentPagesMutation();
  const [provisioning, setProvisioning] = useState(false);
  const provisionedRef = useRef<string | null>(null);

  const pageLabel = navItem
    ? t(navItem.labelKey as Parameters<typeof t>[0])
    : pageId;

  const localePages = useMemo(() => {
    const map = new Map<Locale, ContentPageDto>();
    for (const p of pages ?? []) {
      if (p.pageId === pageId) map.set(p.locale as Locale, p);
    }
    return map;
  }, [pages, pageId]);

  // Auto-create all missing content once, then ensure current page locales
  useEffect(() => {
    if (!navItem || !canManage || isLoading) return;
    if (provisionedRef.current === pageId) return;

    let cancelled = false;
    (async () => {
      setProvisioning(true);
      try {
        await ensureAll().unwrap();
        for (const locale of LOCALES) {
          if (!localePages.has(locale)) {
            await ensurePage({ pageId: navItem.pageId, locale }).unwrap();
          }
        }
        if (!cancelled) {
          provisionedRef.current = pageId;
          await refetch();
        }
      } catch {
        // read-only users or API errors — editor shows empty state
      } finally {
        if (!cancelled) setProvisioning(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [navItem, canManage, isLoading, pageId, ensureAll, ensurePage, localePages, refetch]);

  if (!navItem) {
    return <Navigate to="/content/faq" replace />;
  }

  const publishedCount = LOCALES.filter((l) => localePages.get(l)?.status === 'PUBLISHED').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-primary-600">
            {t('admin.content.title')}
          </p>
          <h1 className="text-xl font-bold text-gray-900">{pageLabel}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {t('admin.content.pageManageHint')} · <code className="text-xs">{navItem.publicPath}</code>
          </p>
        </div>
        <Badge color={publishedCount === 3 ? 'green' : publishedCount > 0 ? 'orange' : 'gray'}>
          {publishedCount}/3 {t('admin.content.statusPublished').toLowerCase()}
        </Badge>
      </div>

      <div className="flex flex-wrap gap-2">
        {LOCALES.map((locale) => {
          const row = localePages.get(locale);
          return (
            <Button
              key={locale}
              size="sm"
              variant={activeLocale === locale ? 'primary' : 'secondary'}
              onClick={() => setActiveLocale(locale)}
            >
              {locale.toUpperCase()}
              {row && (
                <span className="ml-1.5 text-[10px] opacity-75">
                  {row.status === 'PUBLISHED' ? '●' : '○'}
                </span>
              )}
            </Button>
          );
        })}
      </div>

      {isLoading ? (
        <PageLoader text={t('admin.loading')} />
      ) : (
        <ContentLocaleEditor
          pageId={navItem.pageId as InfoPageId}
          pageLabel={pageLabel}
          locale={activeLocale}
          page={localePages.get(activeLocale) ?? null}
          publicPath={navItem.publicPath}
          ensuring={provisioning && !localePages.has(activeLocale)}
          onChanged={() => refetch()}
        />
      )}

      <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
        <p className="text-xs font-medium text-gray-500">{t('admin.content.allPages')}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {CONTENT_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.pageId}
              to={item.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-1.5 text-xs font-medium ${
                  isActive ? 'bg-primary-100 text-primary-700' : 'bg-white text-gray-600 hover:bg-gray-100'
                }`
              }
            >
              {t(item.labelKey as Parameters<typeof t>[0])}
            </NavLink>
          ))}
        </div>
      </div>
    </div>
  );
}
