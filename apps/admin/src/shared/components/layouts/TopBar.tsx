import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearCredentials } from '@/store/slices/authSlice';
import { useLogoutMutation, useLazyEnsureCsrfQuery } from '@/services/endpoints/auth/authApi';
import { Button } from '@cars/ui/components';
import { MenuIcon } from '@cars/ui/icons';
import { DropdownMenu } from '@cars/ui/overlays';
import { NotificationBell } from '@/shared/components/notifications/NotificationBell';
import { usePermissions } from '@/shared/hooks/usePermissions';
import { t } from '@/shared/utils/t';

interface TopBarProps {
  onMenuClick?: () => void;
}

interface AccountMenuLink {
  key: string;
  to: string;
  labelKey: Parameters<typeof t>[0];
  permission: string;
}

/** Settings / config areas editable in admin — shown in the account menu when permitted. */
const ACCOUNT_SETTINGS_LINKS: AccountMenuLink[] = [
  {
    key: 'platform-settings',
    to: '/settings',
    labelKey: 'admin.settings.title',
    permission: 'settings.manage',
  },
  {
    key: 'ai',
    to: '/ai',
    labelKey: 'admin.ai.title',
    permission: 'ai.read',
  },
  {
    key: 'roles',
    to: '/roles',
    labelKey: 'admin.roles.title',
    permission: 'roles.manage',
  },
  {
    key: 'staff',
    to: '/admin-users',
    labelKey: 'admin.staff.title',
    permission: 'admin_users.manage',
  },
];

function userInitials(firstName?: string | null, lastName?: string | null, email?: string | null): string {
  const a = firstName?.trim()?.[0];
  const b = lastName?.trim()?.[0];
  if (a && b) return `${a}${b}`.toUpperCase();
  if (a) return a.toUpperCase();
  if (email?.trim()?.[0]) return email.trim()[0].toUpperCase();
  return 'A';
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const { hasPermission, isSuperAdmin } = usePermissions();
  const [logout] = useLogoutMutation();
  const [ensureCsrf] = useLazyEnsureCsrfQuery();

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim()
    || user?.email
    || t('admin.topbar.account');

  const menuItems = useMemo(() => {
    const links = ACCOUNT_SETTINGS_LINKS.filter(
      (item) => isSuperAdmin || hasPermission(item.permission),
    ).map((item) => ({
      key: item.key,
      label: t(item.labelKey),
      onClick: () => navigate(item.to),
    }));

    return [
      ...links,
      {
        key: 'logout',
        label: t('auth.logout'),
        variant: 'danger' as const,
        onClick: () => {
          void (async () => {
            try {
              await ensureCsrf().unwrap();
              await logout().unwrap();
            } catch {
              /* clear local session anyway */
            } finally {
              dispatch(clearCredentials());
              navigate('/login', { replace: true });
            }
          })();
        },
      },
    ];
  }, [dispatch, ensureCsrf, hasPermission, isSuperAdmin, logout, navigate]);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-gray-100 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label={t('admin.topbar.openMenu')}
          onClick={onMenuClick}
        >
          <MenuIcon size={20} />
        </Button>
        <h1 className="truncate text-base font-semibold text-gray-900 sm:text-lg">
          {t('admin.login.subtitle')}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <NotificationBell />

        <DropdownMenu
          align="right"
          ariaLabel={t('admin.topbar.accountMenu')}
          header={
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gray-900" title={displayName}>
                {displayName}
              </p>
              {user?.email && (
                <p className="mt-0.5 truncate text-xs text-gray-500" title={user.email}>
                  {user.email}
                </p>
              )}
            </div>
          }
          trigger={
            <span className="inline-flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-gray-50">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-50 text-xs font-semibold text-primary-700"
                aria-hidden
              >
                {userInitials(user?.firstName, user?.lastName, user?.email)}
              </span>
              <span className="hidden max-w-[10rem] truncate text-sm font-medium text-gray-700 sm:inline">
                {displayName}
              </span>
            </span>
          }
          items={menuItems}
        />
      </div>
    </header>
  );
}
