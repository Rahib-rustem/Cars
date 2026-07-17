'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { Button, cn } from '@/design-system';
import { DropdownMenu } from '@cars/ui/overlays';
import { HeartIcon, LogoutIcon, MenuIcon, UserIcon, XIcon } from '@cars/ui/icons';
import { NotificationBell } from '@/shared/components/notifications/NotificationBell';
import { useSalonCompanyName } from '@/modules/dashboard/hooks/useSalonCompanyName';

function accountHref(role: string | undefined): string {
  if (role === 'DEALER' || role === 'ADMIN') return '/dashboard';
  return '/account';
}

/** Display AZ mobile numbers in a readable form */
function formatPhoneDisplay(phone: string | null | undefined): string | null {
  if (!phone?.trim()) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('994')) {
    return `+994 ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  if (digits.length === 9) {
    return `+994 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }
  return phone;
}

function NavLinkItem({
  href,
  children,
  onClick,
}: {
  href: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="text-sm font-medium text-gray-600 transition-colors hover:text-gray-900"
    >
      {children}
    </Link>
  );
}

function UserAvatarButton() {
  return (
    <span
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-full border border-gray-200',
        'bg-primary-50 text-primary-700 transition hover:border-primary-200 hover:bg-primary-100',
      )}
    >
      <UserIcon size={18} />
    </span>
  );
}

export function Navbar() {
  const router = useRouter();
  const { user, authHint, logout } = useAuth();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const showAccount = !!user || authHint;
  const cabinetHref = user ? accountHref(user.role) : '/account';
  const isDealer = user?.role === 'DEALER' || user?.role === 'ADMIN';
  const companyName = useSalonCompanyName(Boolean(isDealer));
  const phoneDisplay = formatPhoneDisplay(user?.phone);
  const personName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();

  const menuLabel = isDealer ? t('nav.accountSalon') : t('nav.phoneLabel');
  const menuTitle = isDealer
    ? companyName || personName || user?.email || t('nav.accountNameMissing')
    : phoneDisplay || personName || t('nav.phoneMissing');
  const menuTitleClass = isDealer
    ? 'mt-0.5 truncate text-sm font-semibold text-gray-900'
    : 'mt-0.5 truncate text-sm font-semibold tabular-nums text-gray-900';

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="mr-2 flex shrink-0 items-center gap-0.5">
          <span className="text-xl font-bold text-primary-600">Cars</span>
          <span className="text-xl font-bold text-gray-900">.az</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <NavLinkItem href="/cars">{t('nav.cars')}</NavLinkItem>
          <NavLinkItem href="/dealers">{t('nav.dealers')}</NavLinkItem>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {user && <NotificationBell />}

          <Button
            variant="ghost"
            size="icon"
            asChild
            className="hidden text-gray-600 sm:inline-flex"
            aria-label={t('favorites.title')}
          >
            <Link href="/account/favorites">
              <HeartIcon size={18} />
            </Link>
          </Button>

          <Button size="sm" asChild className="hidden sm:inline-flex">
            <Link href="/cars/create">{t('nav.post')}</Link>
          </Button>

          {showAccount ? (
            user ? (
              <DropdownMenu
                align="right"
                showChevron={false}
                ariaLabel={t('nav.userMenu')}
                trigger={<UserAvatarButton />}
                header={
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                      {menuLabel}
                    </p>
                    <p className={menuTitleClass} title={menuTitle}>
                      {menuTitle}
                    </p>
                  </div>
                }
                items={[
                  {
                    key: 'cabinet',
                    label: t('nav.dashboard'),
                    onClick: () => router.push(cabinetHref),
                  },
                  {
                    key: 'favorites',
                    label: t('favorites.title'),
                    onClick: () => router.push('/account/favorites'),
                  },
                  {
                    key: 'logout',
                    label: t('nav.logout'),
                    variant: 'danger',
                    onClick: logout,
                  },
                ]}
              />
            ) : (
              /* Same chrome as logged-in avatar until session hydrates — no empty flash */
              <span className="inline-flex" aria-hidden>
                <UserAvatarButton />
              </span>
            )
          ) : (
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">{t('nav.login')}</Link>
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={t('nav.menu')}
            aria-expanded={menuOpen}
            className="md:hidden"
          >
            {menuOpen ? <XIcon size={20} /> : <MenuIcon size={20} />}
          </Button>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-gray-100 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <Link
              href="/cars"
              className="rounded-lg px-2 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
              onClick={() => setMenuOpen(false)}
            >
              {t('nav.cars')}
            </Link>
            <Link
              href="/dealers"
              className="rounded-lg px-2 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
              onClick={() => setMenuOpen(false)}
            >
              {t('nav.dealers')}
            </Link>
            <Link
              href="/account/favorites"
              className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
              onClick={() => setMenuOpen(false)}
            >
              <HeartIcon size={16} />
              {t('favorites.title')}
            </Link>
            <Link
              href="/cars/create"
              className="rounded-lg px-2 py-2.5 text-sm font-semibold text-primary-700 hover:bg-primary-50"
              onClick={() => setMenuOpen(false)}
            >
              {t('nav.post')}
            </Link>
            {showAccount ? (
              user ? (
                <>
                  <p className="px-2 py-1.5 text-xs text-gray-500">
                    <span className="block uppercase tracking-wide text-gray-400">{menuLabel}</span>
                    <span
                      className={`mt-0.5 block truncate font-medium text-gray-800 ${isDealer ? '' : 'tabular-nums'}`}
                    >
                      {menuTitle}
                    </span>
                  </p>
                  <Link
                    href={cabinetHref}
                    className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
                    onClick={() => setMenuOpen(false)}
                  >
                    <UserIcon size={16} />
                    {t('nav.dashboard')}
                  </Link>
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                  >
                    <LogoutIcon size={16} />
                    {t('nav.logout')}
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2 px-2 py-2.5 text-sm text-gray-400" aria-hidden>
                  <UserIcon size={16} />
                  {t('nav.dashboard')}
                </div>
              )
            ) : (
              <Link
                href="/login"
                className="rounded-lg px-2 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
                onClick={() => setMenuOpen(false)}
              >
                {t('nav.login')}
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
