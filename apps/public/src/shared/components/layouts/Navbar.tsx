'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '@cars/shared/product';
import { stripLocalePrefix } from '@cars/shared/seo/localeUrl';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { Button, cn } from '@/design-system';
import { DropdownMenu } from '@cars/ui/overlays';
import { HeartIcon, LogoutIcon, MenuIcon, PlusIcon, UserIcon, XIcon } from '@cars/ui/icons';
import { AvtolineLogo } from '@cars/ui/brand';
import { LocaleSwitcher } from '@/shared/components/LocaleSwitcher';
import { NotificationBell } from '@/shared/components/notifications/NotificationBell';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { useSalonCompanyName } from '@/modules/dashboard/hooks/useSalonCompanyName';
import { formatAzPhoneDisplay } from '@/shared/utils/azPhone';

/** Home + listing index share a continuous white chrome with the filter panel. */
function isListingChromePath(pathname: string): boolean {
  const { path } = stripLocalePrefix(pathname);
  return path === '/' || path === '/elanlar';
}

function accountHref(role: string | undefined): string {
  if (role === 'DEALER' || role === 'ADMIN') return '/dashboard';
  return '/account';
}

function displayAccountEmail(email: string | null | undefined): string | null {
  if (!email || email.endsWith('@otp.placeholder')) return null;
  return email;
}

function displayPhone(phone: string | null | undefined): string | null {
  if (!phone?.trim()) return null;
  return formatAzPhoneDisplay(phone) || null;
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
  const pathname = usePathname();
  const { user, authHint, logout } = useAuth();
  const { t, locale } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const homeHref = localizeHref(locale, '/');
  const postHref = localizeHref(locale, '/elanlar/yarat');
  const showAccount = !!user || authHint;
  const cabinetHref = user ? accountHref(user.role) : '/account';
  const isDealer = user?.role === 'DEALER' || user?.role === 'ADMIN';
  const companyName = useSalonCompanyName(Boolean(isDealer));
  const personName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
  const accountEmail = displayAccountEmail(user?.email);
  const phone = displayPhone(user?.phone);
  const listingChrome = isListingChromePath(pathname);

  const showSalonIdentity = PUBLIC_SHOWROOM_PROGRAM_ENABLED && isDealer;
  const menuLabel = showSalonIdentity ? t('nav.accountSalon') : t('account.title');
  const menuTitle = showSalonIdentity
    ? companyName || personName || accountEmail || t('nav.accountNameMissing')
    : personName || phone || t('nav.accountNameMissing');
  const menuTitleClass = showSalonIdentity
    ? 'mt-0.5 truncate text-sm font-semibold text-gray-900'
    : `mt-0.5 truncate text-sm font-semibold text-gray-900 ${!personName && phone ? 'tabular-nums' : ''}`;

  return (
    <header
      className={cn('bg-white', listingChrome ? 'border-b-0' : 'border-b border-gray-200')}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href={homeHref} className="mr-2 flex shrink-0 items-center" aria-label={t('nav.brand')}>
          <AvtolineLogo />
        </Link>

        <nav className="ml-auto flex items-center gap-1.5 sm:gap-2" aria-label={t('nav.primary')}>
          <LocaleSwitcher />

          {/* authHint (cookie-based, available on first render) instead of `user` (resolves
              async after mount) — otherwise the bell mounts a beat late on every refresh and
              shifts LocaleSwitcher's neighbor into place, same flash `showAccount` already
              avoids for the avatar button below. */}
          {showAccount && <NotificationBell />}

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

          <Button
            variant="ghost"
            size="sm"
            asChild
            className="hidden border border-primary-200 text-gray-700 hover:bg-primary-50 sm:inline-flex"
          >
            <Link href={postHref}>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-white">
                <PlusIcon size={11} />
              </span>
              {t('nav.post')}
            </Link>
          </Button>

          <Button
            size="icon"
            asChild
            className="rounded-full sm:hidden"
            aria-label={t('nav.post')}
          >
            <Link href={postHref}>
              <PlusIcon size={18} />
            </Link>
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
              /* Session hint before /auth/me — keep avatar chrome, but navigable */
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="rounded-full p-0"
                aria-label={t('nav.userMenu')}
              >
                <Link href={cabinetHref}>
                  <UserAvatarButton />
                </Link>
              </Button>
            )
          ) : (
            <Button variant="secondary" size="sm" asChild className="hidden sm:inline-flex">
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
        </nav>
      </div>

      {menuOpen && (
        <nav className="border-t border-gray-100 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {!showAccount && (
              <Button
                asChild
                variant="secondary"
                className="mb-1 h-auto w-full justify-start gap-2 px-2 py-2.5 text-sm"
                onClick={() => setMenuOpen(false)}
              >
                <Link href="/login">{t('nav.login')}</Link>
              </Button>
            )}
            <Link
              href="/account/favorites"
              className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
              onClick={() => setMenuOpen(false)}
            >
              <HeartIcon size={16} />
              {t('favorites.title')}
            </Link>
            {showAccount ? (
              user ? (
                <>
                  <p className="px-2 py-1.5 text-xs text-gray-500">
                    <span className="block uppercase tracking-wide text-gray-400">{menuLabel}</span>
                    <span
                      className="mt-0.5 block truncate font-medium text-gray-800"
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
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto w-full justify-start gap-2 rounded-lg px-2 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-600"
                    onClick={() => {
                      setMenuOpen(false);
                      logout();
                    }}
                  >
                    <LogoutIcon size={16} />
                    {t('nav.logout')}
                  </Button>
                </>
              ) : (
                <Link
                  href={cabinetHref}
                  className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
                  onClick={() => setMenuOpen(false)}
                >
                  <UserIcon size={16} />
                  {t('nav.dashboard')}
                </Link>
              )
            ) : null}
          </div>
        </nav>
      )}
    </header>
  );
}
