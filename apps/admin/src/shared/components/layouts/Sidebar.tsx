import { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '@cars/ui';
import { t } from '@/shared/utils/t';
import { usePermissions, useAuth } from '@/shared/hooks/usePermissions';
import { useSidebarPendingCounts } from '@/shared/hooks/useSidebarPendingCounts';
import { ADMIN_NAV_ITEMS } from '@/shared/config/adminNav';
import {
  CONTENT_GROUP_LABELS,
  CONTENT_NAV_ITEMS,
  CONTENT_SETTINGS_NAV,
  isContentAdminPath,
} from '@/shared/config/contentNav';
import type { ContentNavGroup } from '@/shared/config/contentNav';
import { Button, Skeleton, SkeletonText } from '@cars/ui/components';
import { ChevronDownIcon, ChevronRightIcon, GlobeIcon } from '@cars/ui/icons';
import { AvtolineLogo } from '@cars/ui/brand';

interface SidebarNavProps {
  onNavigate?: () => void;
  className?: string;
}

const CONTENT_GROUPS: ContentNavGroup[] = ['company', 'help', 'legal'];

export function SidebarNav({ onNavigate, className }: SidebarNavProps) {
  const { isSuperAdmin } = useAuth();
  const { hasPermission, loading } = usePermissions();
  const { pendingModeration, unseenBusinessApplications, unseenSalonReviews } = useSidebarPendingCounts();
  const location = useLocation();
  const onContentSection = isContentAdminPath(location.pathname);
  const [contentOpen, setContentOpen] = useState(onContentSection);

  useEffect(() => {
    if (onContentSection) setContentOpen(true);
  }, [onContentSection]);

  const canReadContent = isSuperAdmin || hasPermission('content.read');
  const canManageSettings = isSuperAdmin || hasPermission('settings.manage');

  const visibleItems = ADMIN_NAV_ITEMS.filter((item) => {
    if (isSuperAdmin) return true;
    return hasPermission(item.permission);
  });

  const groupedContent = useMemo(() => {
    return CONTENT_GROUPS.map((group) => ({
      group,
      items: CONTENT_NAV_ITEMS.filter((item) => item.group === group),
    }));
  }, []);

  if (loading && !isSuperAdmin) {
    return (
      <div className="space-y-2 px-3 py-4" aria-busy="true">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-3 py-2.5">
            <Skeleton className="h-5 w-5 rounded-md" />
            <SkeletonText className="h-3.5 w-28" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <nav className={cn('flex-1 overflow-y-auto px-3 py-4', className)}>
      <ul className="flex flex-col gap-1">
        {visibleItems.map(({ to, labelKey, Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary-50 text-primary-600'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                )
              }
            >
              <Icon size={17} />
              <span className="flex-1">{t(labelKey as Parameters<typeof t>[0])}</span>
              {to === '/moderation' && pendingModeration > 0 && (
                <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
                  {pendingModeration > 99 ? '99+' : pendingModeration}
                </span>
              )}
              {to === '/business-applications' && unseenBusinessApplications > 0 && (
                <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
                  {unseenBusinessApplications > 99 ? '99+' : unseenBusinessApplications}
                </span>
              )}
              {to === '/dealers' && unseenSalonReviews > 0 && (
                <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white">
                  {unseenSalonReviews > 99 ? '99+' : unseenSalonReviews}
                </span>
              )}
            </NavLink>
          </li>
        ))}

        {canReadContent && (
          <li>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setContentOpen((v) => !v)}
              className={cn(
                'h-auto w-full justify-start gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                onContentSection
                  ? 'bg-primary-50 text-primary-600 hover:bg-primary-50'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
              )}
            >
              <GlobeIcon size={17} />
              <span className="flex-1 text-left">{t('admin.content.title')}</span>
              {contentOpen ? <ChevronDownIcon size={16} /> : <ChevronRightIcon size={16} />}
            </Button>

            {contentOpen && (
              <ul className="ml-4 mt-1 space-y-0.5 border-l border-gray-100 pl-2">
                {groupedContent.map(({ group, items }) => (
                  <li key={group}>
                    <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                      {t(CONTENT_GROUP_LABELS[group] as Parameters<typeof t>[0])}
                    </p>
                    <ul className="space-y-0.5">
                      {items.map((item) => (
                        <li key={item.pageId}>
                          <NavLink
                            to={item.to}
                            onClick={onNavigate}
                            className={({ isActive }) =>
                              cn(
                                'block rounded-lg px-3 py-2 text-sm transition-colors',
                                isActive
                                  ? 'bg-primary-50 font-medium text-primary-600'
                                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                              )
                            }
                          >
                            {t(item.labelKey as Parameters<typeof t>[0])}
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}

                {canManageSettings && (
                  <li className="pt-1">
                    <NavLink
                      to={CONTENT_SETTINGS_NAV.to}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        cn(
                          'block rounded-lg px-3 py-2 text-sm transition-colors',
                          isActive
                            ? 'bg-primary-50 font-medium text-primary-600'
                            : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                        )
                      }
                    >
                      {t(CONTENT_SETTINGS_NAV.labelKey as Parameters<typeof t>[0])}
                    </NavLink>
                  </li>
                )}
              </ul>
            )}
          </li>
        )}
      </ul>
    </nav>
  );
}

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const header = (
    <div className="flex h-16 shrink-0 items-center gap-2 border-b border-gray-100 px-5">
      <AvtolineLogo size="sm" />
      <span className="rounded bg-primary-50 px-1.5 py-0.5 text-xs font-medium text-primary-600">{t('admin.badge')}</span>
    </div>
  );

  return (
    <>
      <aside className="hidden w-56 shrink-0 flex-col border-r border-gray-100 bg-white md:flex">
        {header}
        <SidebarNav />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <Button
            type="button"
            variant="ghost"
            className="absolute inset-0 h-auto w-auto rounded-none bg-black/40 p-0 hover:bg-black/40"
            aria-label={t('nav.closeMenu')}
            onClick={onMobileClose}
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            {header}
            <SidebarNav onNavigate={onMobileClose} />
          </aside>
        </div>
      )}
    </>
  );
}
