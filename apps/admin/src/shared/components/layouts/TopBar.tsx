import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearCredentials } from '@/store/slices/authSlice';
import { Button } from '@cars/ui/components';
import { LogoutIcon } from '@cars/ui/icons';
import { NotificationBell } from '@/shared/components/notifications/NotificationBell';
import { t } from '@/shared/utils/t';

export function TopBar() {
  const dispatch = useAppDispatch();
  const user     = useAppSelector((s) => s.auth.user);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-100 bg-white px-6">
      <h1 className="text-lg font-semibold text-gray-900">{t('admin.login.subtitle')}</h1>

      <div className="flex items-center gap-4">
        <NotificationBell />

        <span className="text-sm font-medium text-gray-700">
          {user?.firstName} {user?.lastName}
        </span>

        <Button
          variant="ghost"
          size="sm"
          leftIcon={<LogoutIcon size={15} />}
          onClick={() => dispatch(clearCredentials())}
        >
          {t('auth.logout')}
        </Button>
      </div>
    </header>
  );
}
