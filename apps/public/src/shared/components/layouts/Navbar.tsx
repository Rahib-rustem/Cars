'use client';

import { type ReactNode, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '@cars/shared/product';
import { stripLocalePrefix } from '@cars/shared/seo/localeUrl';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { Button, cn } from '@/design-system';
import { DropdownMenu } from '@cars/ui/overlays';
import { BookmarkIcon, PhoneIcon, PlusIcon, UserIcon } from '@cars/ui/icons';
import { AvtolineLogo } from '@cars/ui/brand';
import { MobileMenuTrigger } from './MobileMenuDrawer';
import { LocaleSwitcher } from '@/shared/components/LocaleSwitcher';
import { NotificationBell } from '@/shared/components/notifications/NotificationBell';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { useSalonCompanyName } from '@/modules/dashboard/hooks/useSalonCompanyName';
import { AvailabilityHeaderControl } from '@/modules/cars/components/AvailabilityHeaderControl';
import { formatAzPhoneDisplay } from '@/shared/utils/azPhone';
import { accountHref } from '@/shared/utils/accountHref';

/** Home + listing index share a continuous white chrome with the filter panel. */
function isListingChromePath(pathname: string): boolean {
  const { path } = stripLocalePrefix(pathname);
  return path === '/' || path === '/elanlar';
}

function displayAccountEmail(email: string | null | undefined): string | null {
  if (!email || email.endsWith('@otp.placeholder')) return null;
  return email;
}

function displayPhone(phone: string | null | undefined): string | null {
  if (!phone?.trim()) return null;
  return formatAzPhoneDisplay(phone) || null;
}

function UserAvatarButton({ icon = <UserIcon size={18} /> }: { icon?: ReactNode }) {
  return (
    <span
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-full border border-gray-200',
        'bg-primary-50 text-primary-700 transition hover:border-primary-200 hover:bg-primary-100',
      )}
    >
      {icon}
    </span>
  );
}

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, authHint, logout } = useAuth();
  const { t, locale } = useI18n();
  const homeHref = localizeHref(locale, '/');
  const postHref = localizeHref(locale, '/elanlar/yarat');
  const showAccount = !!user || authHint;
  const cabinetHref = user ? accountHref(user.role) : '/account';
  const isDealer = user?.role === 'DEALER'; // admins have no salon or /dashboard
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
      {/* Thin utility bar (desktop trial — istifadəçi: "bəzi platformalarda headerin
          yuxarısında naz bir əlavə navbar olur"): low-frequency, browsing-preference
          items move up here so the main bar has room for a persistent search input.
          Dark on purpose (istifadəçi: "rəngini fərqli edək, adətən tünd olur") so it
          reads as a distinct utility strip, not just a lighter copy of the white header
          below it. lg+ only — below lg these same items still render in the main bar,
          unchanged from before this trial. */}
      <div className="hidden bg-gray-900 lg:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-4 px-6">
          <a
            href="tel:+994102181382"
            className="flex items-center gap-1.5 text-xs font-medium text-gray-300 hover:text-white"
          >
            <PhoneIcon size={13} />
            <span dir="ltr">+994 10 218 13 82</span>
          </a>

          <div className="flex items-center gap-4">
            <Link
              href={localizeHref(locale, '/avtosalonlar')}
              className="text-xs font-medium text-gray-300 hover:text-white"
            >
              {t('autoServices.title')}
            </Link>

            {/* Moved up from the main row (istifadəçi: "saxlanılan buttonun da yuxarıdakı
                kiçik nava keçir") — grouped with the other browsing-preference links here. */}
            <Link
              href="/account/favorites"
              className="flex items-center gap-1 text-xs font-medium text-gray-300 hover:text-white"
            >
              <BookmarkIcon size={13} />
              {t('favorites.title')}
            </Link>

            <LocaleSwitcher variant="dark" />
          </div>
        </div>
      </div>

      <div className="relative mx-auto grid h-14 max-w-7xl grid-cols-[1fr_auto] items-center gap-2 px-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr]">
        {/* Visual size unchanged, tappable area expanded to ~44px via an invisible
            pseudo-element (vertical-only, avoids overlapping the switcher to its right) —
            see docs/SEO_TODO.md's mobile tap-target audit. */}
        <div className="flex min-w-0 shrink-0 items-center gap-4 justify-self-start">
          <Link
            href={homeHref}
            className="relative flex min-w-0 shrink-0 items-center before:absolute before:-inset-y-2 before:inset-x-0 before:content-['']"
            aria-label={t('nav.brand')}
          >
            <AvtolineLogo />
          </Link>
        </div>

        {/* Desktop only — Hamısı / Satışdadır / Sifarişlə; mobile uses the filter sheet. */}
        <div className="hidden justify-self-center lg:block">
          <Suspense fallback={null}>
            <AvailabilityHeaderControl />
          </Suspense>
        </div>

        <div className="col-start-2 flex min-w-0 items-center justify-end justify-self-end gap-2.5 sm:gap-3 lg:col-start-3">
        {/* lg+: both moved into the utility bar above, out of the main row entirely. */}
        <div className="flex items-center gap-2.5 sm:gap-3 lg:hidden">
          <LocaleSwitcher />

          {/* Grouped with the locale switcher (browsing-preference tools), not the right-side
              action cluster — separate from the account/create-listing buttons it has nothing
              to do with. Smaller and plain-ghost since it no longer needs to visually match
              the filled-circle CTA/avatar row on the right. Visible on every breakpoint below
              lg, including the mobile bottom nav's range — saved/"Saxlanılanlar" stays a
              header-only entry point on purpose, not duplicated as its own bottom-nav tab. */}
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="relative -ml-2 h-8 w-8 rounded-full text-gray-600 before:absolute before:-inset-0.5 before:content-[''] hover:bg-gray-100"
            aria-label={t('favorites.title')}
          >
            <Link href="/account/favorites">
              <BookmarkIcon size={16} />
            </Link>
          </Button>
        </div>

        <nav className="flex items-center gap-2.5 sm:gap-3" aria-label={t('nav.primary')}>
          {/* authHint (cookie-based, available on first render) instead of `user` (resolves
              async after mount) — otherwise the bell mounts a beat late on every refresh,
              same flash `showAccount` already avoids for the avatar button below. */}
          {showAccount && <NotificationBell />}

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* border-primary-200 is deliberate here, not an inconsistency: every other
                border in the header (divider, avatar, dropdowns) is neutral gray-200/100 —
                this pill is the one CTA that's meant to visually announce itself. */}
            {/* Desktop only below lg — the mobile bottom nav's raised Yeni elan tab is the
                same destination, no need for both. */}
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="hidden border border-primary-200 text-gray-700 hover:bg-primary-50 lg:inline-flex"
            >
              <Link href={postHref}>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-600 text-white">
                  <PlusIcon size={11} />
                </span>
                {t('nav.post')}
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
                  className="relative rounded-full p-0 before:absolute before:-inset-0.5 before:content-['']"
                  aria-label={t('nav.userMenu')}
                >
                  <Link href={cabinetHref}>
                    <UserAvatarButton />
                  </Link>
                </Button>
              )
            ) : (
              <>
                <Button variant="secondary" size="sm" asChild className="hidden sm:inline-flex">
                  <Link href="/login">{t('nav.login')}</Link>
                </Button>
                {/* Mobile: the hamburger menu (istifadəçi: "menu iconun header də sağ
                    tərəfdə olan daxil olan iconun yerinə qoy") — Daxil ol lives inside
                    it now (MobileMenuDrawer's own tile), so it doesn't need a second,
                    dedicated header icon of its own below sm. */}
                <div className="sm:hidden">
                  <MobileMenuTrigger />
                </div>
              </>
            )}
          </div>
        </nav>
        </div>
      </div>
    </header>
  );
}
