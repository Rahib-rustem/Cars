'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '@cars/shared/product';
import { Button, cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useSalonCompanyName } from '../hooks/useSalonCompanyName';
import { canManage, useDealerRole } from '../hooks/useDealerRole';
import { dashboardApi } from '../services/dashboardApi';
import type { DealerBusinessType } from '@cars/types';
import {
  BadgeCheckIcon, BarChartIcon, CarIcon, ChatBubbleIcon, UserIcon, PlusIcon, UploadIcon, UsersIcon,
} from '@cars/ui/icons';
import type { ComponentType, SVGProps } from 'react';

type IconComp = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

interface NavItem {
  href: string;
  labelKey: string;
  Icon: IconComp;
  exact?: boolean;
  /** Show only for this business type; omit = always */
  forType?: DealerBusinessType;
  /** Hidden for a salon's STAFF (they cannot use it — the server refuses anyway). */
  managersOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', labelKey: 'dash.overview', Icon: BarChartIcon, exact: true },
  { href: '/dashboard/listings', labelKey: 'dash.listings', Icon: CarIcon },
  { href: '/dashboard/import', labelKey: 'dash.import.nav', Icon: UploadIcon, managersOnly: true },
  { href: '/dashboard/inquiries', labelKey: 'dash.inquiries', Icon: ChatBubbleIcon },
  { href: '/dashboard/team', labelKey: 'dash.team.nav', Icon: UsersIcon },
  { href: '/dashboard/verification', labelKey: 'dash.salon.nav', Icon: BadgeCheckIcon, managersOnly: true },
  { href: '/dashboard/account', labelKey: 'dash.account', Icon: UserIcon },
];

interface DashboardSidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { user } = useAuth();
  const companyName = useSalonCompanyName();
  const [businessType, setBusinessType] = useState<DealerBusinessType | null>(null);
  const dealerRole = useDealerRole();

  useEffect(() => {
    let cancelled = false;
    dashboardApi.getSalon()
      .then((salon) => {
        if (!cancelled) setBusinessType(salon.businessType ?? 'SHOWROOM');
      })
      .catch(() => {
        if (!cancelled) setBusinessType('SHOWROOM');
      });
    return () => { cancelled = true; };
  }, []);

  const items = useMemo(
    () => NAV_ITEMS.filter((item) => (!item.forType || item.forType === (businessType ?? 'SHOWROOM'))
      && (!item.managersOnly || dealerRole === null || canManage(dealerRole))),
    [businessType, dealerRole],
  );

  const personName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
  const typeLabel = !PUBLIC_SHOWROOM_PROGRAM_ENABLED
    ? t('dash.account')
    : t('dash.dealer');
  const displayName = companyName || personName || typeLabel;

  return (
    <>
      <div className="mb-6 rounded-xl border border-gray-100 bg-white p-4 shadow-card">
        <p className="text-xs text-gray-500">{typeLabel}</p>
        <p className="mt-0.5 truncate font-semibold text-gray-900" title={displayName}>
          {displayName}
        </p>
      </div>

      <nav>
        <ul className="flex-col gap-1 flex">
          {items.map(({ href, labelKey, Icon, exact }) => {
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
  const { t } = useI18n();

  return (
    <>
      <aside className="hidden w-56 shrink-0 flex-col lg:sticky lg:top-24 lg:flex lg:self-start">
        <SidebarContent />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <Button
            type="button"
            variant="ghost"
            className="absolute inset-0 h-auto w-auto rounded-none bg-black/40 p-0 hover:bg-black/40"
            aria-label={t('nav.closeMenu')}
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
