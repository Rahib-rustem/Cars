'use client';

import { type ComponentType } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { stripLocalePrefix } from '@cars/shared/seo/localeUrl';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { cn } from '@/design-system';
import { ChatBubbleIcon, HomeIcon, PlusIcon, SearchIcon, UserIcon, type IconProps } from '@cars/ui/icons';
import { useToast } from '@cars/ui/overlays';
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

/** No route to link to yet — real free-text listing search doesn't exist on
 * either end (backend or frontend), so this is a placeholder tap target
 * ("Axtarış tezliklə") instead of a half-built search page. Swap for a real
 * `<Link>` once the feature ships. */
function SearchNavButton({ label, comingSoonMessage }: { label: string; comingSoonMessage: string }) {
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() => toast.info(comingSoonMessage)}
      className="flex flex-col items-center justify-center gap-0.5 py-1.5"
    >
      <SearchIcon size={21} className="text-gray-500" />
      <span className="text-[11px] font-medium leading-none text-gray-500">{label}</span>
    </button>
  );
}

/** Persistent mobile-web bottom navigation, turbo.az-style but not a copy of it —
 * turbo's own bar stays pinned; ours hides on scroll-down and reappears on
 * scroll-up (see useHideOnScroll), and the CTA takes our own brand color, not
 * turbo's red. Axtarış stands in for turbo's Seçilmişlər slot — saved stays
 * a header-only entry point instead of duplicating it here (see
 * Navbar.tsx), and free-text listing search doesn't exist yet end-to-end
 * (checked: no backend param, no frontend UI), so it's a "tezliklə" toast
 * for now rather than a half-built search page. Every other tab is always
 * visible and tappable, logged in or not: `/account/inquiries` + the
 * Kabinet target are gated by middleware, which redirects to
 * `/login?redirect=<path>` and sends the user back here after OTP — no
 * client-side auth check needed in this component. */
export function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { t, locale } = useI18n();
  const hiddenByScroll = useHideOnScroll();

  const { path } = stripLocalePrefix(pathname);
  if (hasOwnBottomBar(path)) return null;

  const homeHref = localizeHref(locale, '/');
  const postHref = localizeHref(locale, '/elanlar/yarat');
  const kabinetHref = user ? accountHref(user.role) : '/account';

  const isMessages = path.startsWith('/account/inquiries');
  const isPost = path === '/elanlar/yarat';
  // Catches /account/favorites too — Kabinet is the closest remaining tab
  // to that page now that saved doesn't have its own.
  const isAccount = !isMessages && (path.startsWith('/account') || path.startsWith('/dashboard'));
  const isHome = !isMessages && !isPost && !isAccount;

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
        <SearchNavButton label={t('nav.bottomSearch')} comingSoonMessage={t('nav.searchComingSoon')} />

        <Link href={postHref} className="flex flex-col items-center justify-center gap-0.5">
          <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-primary-600 text-white shadow-lg shadow-primary-600/30">
            <PlusIcon size={22} />
          </span>
          <span className="text-[11px] font-semibold leading-none text-primary-600">
            {t('nav.bottomPost')}
          </span>
        </Link>

        <NavItem
          href="/account/inquiries"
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
