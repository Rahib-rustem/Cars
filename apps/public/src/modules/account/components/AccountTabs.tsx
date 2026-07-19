'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { CarIcon, ChatBubbleIcon, HeartIcon } from '@cars/ui/icons';

interface NavItem {
  href: string;
  labelKey: string;
  Icon: typeof CarIcon;
  exact?: boolean;
}

const TABS: NavItem[] = [
  { href: '/account', labelKey: 'account.myListings', Icon: CarIcon, exact: true },
  { href: '/account/favorites', labelKey: 'favorites.title', Icon: HeartIcon },
  { href: '/account/inquiries', labelKey: 'account.inquiries', Icon: ChatBubbleIcon },
];

export function AccountTabs() {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav className="flex gap-1 overflow-x-auto rounded-lg border border-gray-100 bg-gray-50 p-1">
      {TABS.map(({ href, labelKey, Icon, exact }) => {
        const isActive = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-white text-primary-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900',
            )}
          >
            <Icon size={16} />
            {t(labelKey as Parameters<typeof t>[0])}
          </Link>
        );
      })}
    </nav>
  );
}
