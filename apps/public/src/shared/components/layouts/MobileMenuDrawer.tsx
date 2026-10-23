'use client';

import { type ComponentType, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { cn } from '@/design-system';
import {
  BuildingIcon,
  ListIcon,
  LoginIcon,
  MenuIcon,
  PlusIcon,
  ShieldIcon,
  UserIcon,
  type IconProps,
} from '@cars/ui/icons';
import { localizeHref } from '@/shared/i18n/localizeHref';

type Tone = 'amber' | 'violet' | 'emerald' | 'sky';

/** Same hex values as the Flutter app's MainDrawer tone system — ported
 * unchanged for pixel parity, not just a similar palette. */
const TONE_CLASSES: Record<Tone, string> = {
  amber: 'bg-[#B45309]',
  violet: 'bg-[#6D28D9]',
  emerald: 'bg-[#047857]',
  sky: 'bg-[#0369A1]',
};
const TONE_TEXT_CLASSES: Record<Tone, string> = {
  amber: 'text-[#B45309]',
  violet: 'text-[#6D28D9]',
  emerald: 'text-[#047857]',
  sky: 'text-[#0369A1]',
};

function DrawerTile({
  icon: Icon,
  label,
  tone,
  href,
  onNavigate,
}: {
  icon: ComponentType<IconProps>;
  label: string;
  tone: Tone;
  href: string;
  onNavigate: () => void;
}) {
  return (
    <Link href={href} onClick={onNavigate} className="flex items-center gap-3 px-4 py-3">
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
          TONE_CLASSES[tone],
        )}
      >
        <Icon size={18} className="text-white" />
      </span>
      <span className={cn('text-sm font-bold', TONE_TEXT_CLASSES[tone])}>{label}</span>
    </Link>
  );
}

function DrawerTileSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-3" aria-hidden>
      <span className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-gray-200" />
      <span className="h-4 w-24 animate-pulse rounded bg-gray-200" />
    </div>
  );
}

/** Everything that used to live only on desktop's Navbar (Elan yerləşdir,
 * Avtosalonlar, Kabinet-adjacent links) or nowhere at all on mobile web —
 * reached from a hamburger icon in Navbar's own header, below `sm`, in the
 * exact slot the anonymous-state login icon used to occupy (istifadəçi:
 * "menu iconun header də sağ tərəfdə olan daxil olan iconun yerinə qoy və
 * daxil olanı da header dən sil") — Daxil ol lives inside the drawer now,
 * so that dedicated icon is gone. Tried living on the Home feed's own
 * results header first (matching the Flutter app's per-tab placement) —
 * moved here instead since this menu's contents (Avtosalonlar, Profil,
 * Məxfilik...) are global, not Home-specific, and Navbar renders on every
 * page already. Settings has no separate page here the way the app splits
 * Profil/Tənzimləmələr — BuyerProfileView already covers both (account
 * details + account deletion), so there's one tile, not two. */
export function MobileMenuTrigger() {
  const [open, setOpen] = useState(false);
  const { user, isLoading, authHint } = useAuth();
  const { t, locale } = useI18n();

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  const close = () => setOpen(false);
  const isDealer = user?.role === 'DEALER'; // admins have no salon or /dashboard
  const restoring = !user && isLoading && authHint;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('nav.menu')}
        className="flex h-9 w-9 shrink-0 items-center justify-center text-gray-700"
      >
        <MenuIcon size={22} />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              role="presentation"
              onClick={close}
              className="absolute inset-0 bg-black/40 motion-safe:animate-fadeIn"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t('nav.menu')}
              className="absolute inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col overflow-y-auto bg-white pb-[env(safe-area-inset-bottom)] shadow-xl motion-safe:animate-slideInLeft"
            >
              <div className="px-4 pb-2 pt-4">
                <p className="text-lg font-bold text-gray-900">{t('nav.brand')}</p>
              </div>

              <DrawerTile
                icon={PlusIcon}
                label={t('listing.create.title')}
                tone="amber"
                href={localizeHref(locale, '/elanlar/yarat')}
                onNavigate={close}
              />
              <DrawerTile
                icon={BuildingIcon}
                label={t('autoServices.title')}
                tone="violet"
                href={localizeHref(locale, '/avtosalonlar')}
                onNavigate={close}
              />

              {user ? (
                <>
                  <DrawerTile
                    icon={ListIcon}
                    label={t('account.myListings')}
                    tone="emerald"
                    href={isDealer ? '/dashboard/listings' : '/account'}
                    onNavigate={close}
                  />
                  <DrawerTile
                    icon={UserIcon}
                    label={t('account.profile')}
                    tone="sky"
                    href="/account/profile"
                    onNavigate={close}
                  />
                </>
              ) : restoring ? (
                <DrawerTileSkeleton />
              ) : (
                <DrawerTile
                  icon={LoginIcon}
                  label={t('nav.login')}
                  tone="sky"
                  href="/login"
                  onNavigate={close}
                />
              )}

              <div className="mt-auto border-t border-gray-100 pt-1">
                <DrawerTile
                  icon={ShieldIcon}
                  label={t('footer.privacy')}
                  tone="sky"
                  href="/sehifeler/mexfilik"
                  onNavigate={close}
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
