'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { BuildingIcon, ChatBubbleIcon, HeartIcon, ListIcon, UserIcon } from '@cars/ui/icons';
import { useInquiriesUnread } from '../contexts/InquiriesUnreadContext';
import { useBusinessTabAttention } from '../hooks/useBusinessTabAttention';
import type { TranslationKey } from '@cars/shared/i18n';

interface NavItem {
  href: string;
  labelKey: TranslationKey;
  Icon: typeof ListIcon;
  exact?: boolean;
}

/** One nav item = one job. Never mix listings with personal info on the same screen. */
const TABS: NavItem[] = [
  { href: '/account', labelKey: 'account.myListings', Icon: ListIcon, exact: true },
  { href: '/account/favorites', labelKey: 'favorites.title', Icon: HeartIcon },
  { href: '/account/inquiries', labelKey: 'account.inquiries', Icon: ChatBubbleIcon },
  { href: '/account/profile', labelKey: 'account.personalInfo', Icon: UserIcon },
  { href: '/account/business', labelKey: 'business.nav', Icon: BuildingIcon },
];

export function AccountTabs() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { unreadCount } = useInquiriesUnread();
  const { showBadge: businessAttention, kind: businessKind } = useBusinessTabAttention();

  return (
    <nav
      className="flex gap-1 overflow-x-auto rounded-xl border border-gray-200 bg-white p-1 shadow-sm"
      aria-label={t('account.title')}
    >
      {TABS.map(({ href, labelKey, Icon, exact }) => {
        const isActive = exact ? pathname === href : pathname.startsWith(href);
        const showBadge = href === '/account/inquiries' && unreadCount > 0;
        const showBusinessBadge = href === '/account/business' && businessAttention;
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'relative flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary-50 text-primary-800'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
            )}
          >
            <span className="relative">
              <Icon size={16} className={isActive ? 'text-primary-600' : 'text-gray-400'} />
              {showBadge && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </span>
            {t(labelKey)}
            {showBusinessBadge && (
              <span
                role="status"
                aria-label={t(businessKind === 'pending' ? 'business.tab.pending' : 'business.tab.attention')}
                className="flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold leading-none text-amber-950"
              >
                1
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
