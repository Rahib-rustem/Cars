'use client';

import { type ComponentType } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { stripLocalePrefix } from '@cars/shared/seo/localeUrl';
import { PATH_SEARCH } from '@cars/shared/seo';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { cn } from '@/design-system';
import { ChatBubbleIcon, HomeIcon, PlusIcon, SearchIcon, UserIcon, type IconProps } from '@cars/ui/icons';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { accountHref } from '@/shared/utils/accountHref';
import { useHideOnScroll } from '@/shared/hooks/useHideOnScroll';

/** Routes that already have their own mobile bottom/menu chrome — car detail's
 * call/WhatsApp bar, the dealer contact bar, the create-listing wizard's step
 * bar, and the dealer back-office (its own hamburger menu, a different nav
 * model entirely). Showing the public bottom nav on top of any of these would
 * either stack two bars or duplicate a destination the user is already in. */
export function hasOwnBottomBar(path: string): boolean {
  if (/^\/elanlar\/[^/]+$/.test(path)) return true;
  if (/^\/(dealers|avtosalonlar)\/[^/]+$/.test(path)) return true;
  if (path === '/dashboard' || path.startsWith('/dashboard/')) return true;
  return false;
}

type NavItemProps = {
  href: string;
  label: string;
  icon: ComponentType<IconProps>;
  active: boolean;
};

function NavItem({ href, label, icon: Icon, active }: NavItemProps) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className="flex flex-col items-center justify-center gap-0.5 py-1.5"
    >
      <Icon size={21} className={active ? 'text-primary-600' : 'text-gray-500'} />
      <span
        className={cn(
          'text-[11px] leading-none',
          active ? 'font-semibold text-primary-600' : 'font-medium text-gray-500',
        )}
      >
        {label}
      </span>
    </Link>
  );
}

/** Persistent mobile-web bottom navigation, in the style of large classifieds
 * apps but not a copy of any one of them — the external reference's own bar
 * stays pinned; ours hides on scroll-down and reappears on scroll-up (see
 * useHideOnScroll), and the CTA takes our own brand color, not a copied one.
 * Axtarış stands in for the reference's own saved-search slot — saved stays
 * a header-only entry point instead of duplicating it here (see
 * Navbar.tsx). Every other tab is always visible and tappable, logged in or
 * not: `/account/inquiries` + the Kabinet target are gated by middleware,
 * which redirects to `/login?redirect=<path>` and sends the user back here
 * after OTP — no client-side auth check needed in this component. */
export function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const hiddenByScroll = useHideOnScroll();

  const { path } = stripLocalePrefix(pathname);
  if (hasOwnBottomBar(path)) return null;

  const homeHref = localizeHref(locale, '/');
  const searchHref = localizeHref(locale, PATH_SEARCH);
  const postHref = localizeHref(locale, '/elanlar/yarat');
  const kabinetHref = user ? accountHref(user.role) : '/account';
  // One inbox per role, like the Flutter app's single Messages tab: a salon's is the dashboard
  // inbox (stages, reply templates) — the same place its inquiry notifications already link to.
  // It used to open /account/inquiries, a second buyer-style inbox of the same threads.
  const messagesHref = user?.role === 'DEALER' ? '/dashboard/inquiries' : '/account/inquiries';

  const isMessages = path.startsWith('/account/inquiries');
  const isSearch = path === PATH_SEARCH;
  const isPost = path === '/elanlar/yarat';
  // Catches /account/favorites too — Kabinet is the closest remaining tab
  // to that page now that saved doesn't have its own.
  const isAccount = !isMessages && (path.startsWith('/account') || path.startsWith('/dashboard'));
  const isHome = !isMessages && !isSearch && !isPost && !isAccount;

  return (
    <nav
      aria-label={t('nav.primary')}
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] transition-transform duration-200 lg:hidden',
        hiddenByScroll && 'translate-y-full',
      )}
    >
      <div className="grid h-14 grid-cols-5 items-stretch">
        <NavItem href={homeHref} label={t('nav.bottomHome')} icon={HomeIcon} active={isHome} />
        <NavItem href={searchHref} label={t('nav.bottomSearch')} icon={SearchIcon} active={isSearch} />

        <Link href={postHref} className="flex flex-col items-center justify-center gap-0.5">
          {/* A thin white halo around the circle itself, same as the Flutter
              app's FAB (istifadəçi: "dairənin kənarı ilə bir neçə milli ağ
              məsafə olsun") — only the poke above the bar (over the page
              background) reads as a ring; the lower half blends into the
              bar's own white. */}
          <span className="-mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-white">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary-600 to-primary-400 text-white shadow-lg shadow-primary-600/30">
              <PlusIcon size={26} />
            </span>
          </span>
          <span className="text-[11px] font-semibold leading-none text-primary-600">
            {t('nav.bottomPost')}
          </span>
        </Link>

        <NavItem
          href={messagesHref}
          label={t('nav.bottomMessages')}
          icon={ChatBubbleIcon}
          active={isMessages}
        />
        <NavItem href={kabinetHref} label={t('nav.bottomAccount')} icon={UserIcon} active={isAccount} />
      </div>
    </nav>
  );
}

/** Reserves the bar's own height in normal document flow (between page
 * content and the footer) on every route except the ones where BottomNav
 * itself renders nothing — keeps the footer from being covered without
 * touching every page's own bottom padding. */
export function BottomNavSpacer() {
  const pathname = usePathname();
  const { path } = stripLocalePrefix(pathname);
  if (hasOwnBottomBar(path)) return null;
  return <div className="h-14 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-hidden />;
}
