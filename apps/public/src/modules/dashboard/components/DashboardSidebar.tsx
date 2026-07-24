'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useSalonCompanyName } from '../hooks/useSalonCompanyName';
import {
  BarChartIcon, CarIcon, ChatBubbleIcon, UserIcon, PlusIcon, BadgeCheckIcon,
} from '@cars/ui/icons';
import type { ComponentType, SVGProps } from 'react';

type IconComp = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

interface NavItem {
  href:     string;
  labelKey: string;
  Icon:     IconComp;
  exact?:   boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard',              labelKey: 'dash.overview',  Icon: BarChartIcon,   exact: true },
  { href: '/dashboard/listings',     labelKey: 'dash.listings',  Icon: CarIcon },
  { href: '/dashboard/inquiries',    labelKey: 'dash.inquiries', Icon: ChatBubbleIcon },
  { href: '/dashboard/verification', labelKey: 'dash.salon.nav', Icon: BadgeCheckIcon },
  { href: '/dashboard/importer',     labelKey: 'importer.nav', Icon: CarIcon },
  { href: '/dashboard/account',      labelKey: 'dash.account',   Icon: UserIcon },
];

interface DashboardSidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t }    = useI18n();
  const { user } = useAuth();
  const companyName = useSalonCompanyName();
  const personName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
  const displayName = companyName || personName || t('dealer.title');

  return (
    <>
      <div className="mb-6 rounded-xl border border-gray-100 bg-white p-4 shadow-card">
        <p className="text-xs text-gray-500">{t('dealer.title')}</p>
        <p className="mt-0.5 truncate font-semibold text-gray-900" title={displayName}>
          {displayName}
        </p>
      </div>

      <nav>
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ href, labelKey, Icon, exact }) => {
            const isActive = exact ? pathname === href : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                  )}
                >
                  <Icon size={17} />
                  {t(labelKey as Parameters<typeof t>[0])}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6">
        <Link
          href="/dashboard/create"
          onClick={onNavigate}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
        >
          <PlusIcon size={16} />
          {t('nav.post')}
        </Link>
      </div>
    </>
  );
}

export function DashboardSidebar({ mobileOpen = false, onMobileClose }: DashboardSidebarProps) {
  return (
    <>
      <aside className="hidden w-56 shrink-0 flex-col lg:flex">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close menu"
            onClick={onMobileClose}
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col bg-white p-4 shadow-xl">
            <SidebarContent onNavigate={onMobileClose} />
          </aside>
        </div>
      )}
    </>
  );
}
