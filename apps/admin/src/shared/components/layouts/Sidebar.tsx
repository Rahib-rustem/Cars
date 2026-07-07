import { NavLink } from 'react-router-dom';
import { cn } from '@cars/ui';
import { t } from '@/shared/utils/t';
import { usePermissions, useAuth } from '@/shared/hooks/usePermissions';
import { useSidebarPendingCounts } from '@/shared/hooks/useSidebarPendingCounts';
import { ADMIN_NAV_ITEMS } from '@/shared/config/adminNav';
import { PageLoader } from '@cars/ui/components';

export function Sidebar() {
  const { isSuperAdmin } = useAuth();
  const { hasPermission, loading } = usePermissions();
  const { pendingModeration } = useSidebarPendingCounts();

  if (loading && !isSuperAdmin) {
    return (
      <aside className="hidden w-56 shrink-0 border-r border-gray-100 bg-white md:flex">
        <PageLoader className="h-full w-full" />
      </aside>
    );
  }

  const visibleItems = ADMIN_NAV_ITEMS.filter((item) => {
    if (isSuperAdmin) return true;
    return hasPermission(item.permission);
  });

  return (
    <aside className="hidden w-56 shrink-0 flex-col border-r border-gray-100 bg-white md:flex">
      <div className="flex h-16 items-center gap-2 border-b border-gray-100 px-5">
        <span className="text-lg font-bold text-primary-600">Cars</span>
        <span className="text-lg font-bold text-gray-900">.az</span>
        <span className="ml-1 rounded bg-primary-50 px-1.5 py-0.5 text-xs font-medium text-primary-600">Admin</span>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="flex flex-col gap-1">
          {visibleItems.map(({ to, labelKey, Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary-50 text-primary-600'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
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
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
