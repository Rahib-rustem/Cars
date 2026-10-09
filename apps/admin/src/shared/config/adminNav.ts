import type { ComponentType, SVGProps } from 'react';
import {
  BarChartIcon,
  SearchIcon,
  CarIcon,
  BuildingIcon,
  ListIcon,
  UsersIcon,
  TrendingUpIcon,
  SettingsIcon,
  ShieldIcon,
  LockIcon,
  UserIcon,
  GridIcon,
  AlertIcon,
} from '@cars/ui/icons';
import { hasPermissionKey } from '@/shared/utils/hasPermissionKey';
import { isContentAdminPath } from './contentNav';

type IconComponent = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

export interface AdminNavItem {
  to: string;
  labelKey: string;
  Icon: IconComponent;
  permission: string;
  /** Admin-user/role management is exclusively a super-admin capability — never
   * grantable via a custom role's permission set, so this bypasses the normal
   * permission-key check entirely instead of relying on no role ever being
   * seeded with admin_users.manage/roles.manage. */
  superAdminOnly?: boolean;
}

/** Sidebar nav + default landing route order (first match wins). */
export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { to: '/dashboard', labelKey: 'admin.dash.title', Icon: BarChartIcon, permission: 'dashboard.read' },
  { to: '/moderation', labelKey: 'admin.mod.title', Icon: SearchIcon, permission: 'moderation.read' },
  { to: '/cars', labelKey: 'admin.cars.title', Icon: CarIcon, permission: 'cars.read' },
  { to: '/vehicle-catalog', labelKey: 'admin.vehicleCatalog.title', Icon: GridIcon, permission: 'vehicle_catalog.read' },
  { to: '/avtosalonlar', labelKey: 'admin.dealers.title', Icon: BuildingIcon, permission: 'dealers.read' },
  { to: '/business-applications', labelKey: 'admin.business.title', Icon: ListIcon, permission: 'dealers.read' },
  { to: '/reports', labelKey: 'admin.reports.title', Icon: AlertIcon, permission: 'reports.read' },
  { to: '/users', labelKey: 'admin.users.title', Icon: UsersIcon, permission: 'users.read' },
  { to: '/admin-users', labelKey: 'admin.staff.title', Icon: UserIcon, permission: 'admin_users.manage', superAdminOnly: true },
  { to: '/statistics', labelKey: 'admin.stats.title', Icon: TrendingUpIcon, permission: 'statistics.read' },
  { to: '/ai', labelKey: 'admin.ai.title', Icon: ShieldIcon, permission: 'ai.read' },
  { to: '/roles', labelKey: 'admin.roles.title', Icon: LockIcon, permission: 'roles.manage', superAdminOnly: true },
  { to: '/settings', labelKey: 'admin.settings.title', Icon: SettingsIcon, permission: 'settings.manage' },
];

export function getFirstAccessibleAdminPath(
  permissions: string[],
  isSuperAdmin: boolean,
): string {
  if (isSuperAdmin) return '/dashboard';
  const match = ADMIN_NAV_ITEMS.find(
    (item) => !item.superAdminOnly && hasPermissionKey(permissions, item.permission),
  );
  if (match) return match.to;
  if (hasPermissionKey(permissions, 'content.read')) return '/content/faq';
  return '/dashboard';
}

export function canAccessAdminPath(
  permissions: string[],
  path: string,
  isSuperAdmin: boolean,
): boolean {
  if (isSuperAdmin) return true;
  if (isContentAdminPath(path)) {
    return hasPermissionKey(permissions, 'content.read');
  }
  const item = ADMIN_NAV_ITEMS.find((nav) => nav.to === path);
  if (!item) return true;
  if (item.superAdminOnly) return false;
  return hasPermissionKey(permissions, item.permission);
}
