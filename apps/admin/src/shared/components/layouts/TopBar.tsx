import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearCredentials } from '@/store/slices/authSlice';
import { Button } from '@cars/ui/components';
import { LogoutIcon, MenuIcon } from '@cars/ui/icons';
import { NotificationBell } from '@/shared/components/notifications/NotificationBell';
import { t } from '@/shared/utils/t';

interface TopBarProps {
  onMenuClick?: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const dispatch = useAppDispatch();
  const user     = useAppSelector((s) => s.auth.user);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-gray-100 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Open menu"
          onClick={onMenuClick}
        >
          <MenuIcon size={20} />
        </Button>
        <h1 className="truncate text-base font-semibold text-gray-900 sm:text-lg">
          {t('admin.login.subtitle')}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <NotificationBell />

        <span className="hidden text-sm font-medium text-gray-700 sm:inline">
          {user?.firstName} {user?.lastName}
        </span>

        <Button
          variant="ghost"
          size="sm"
          leftIcon={<LogoutIcon size={15} />}
          onClick={() => dispatch(clearCredentials())}
        >
          <span className="hidden sm:inline">{t('auth.logout')}</span>
        </Button>
      </div>
    </header>
  );
}
