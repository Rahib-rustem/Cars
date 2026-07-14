'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { Button } from '@/design-system';
import { MenuIcon, XIcon, LogoutIcon, HeartIcon } from '@cars/ui/icons';

function accountHref(role: string | undefined): string {
  if (role === 'DEALER' || role === 'ADMIN') return '/dashboard';
  return '/account';
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const homeLink = user ? accountHref(user.role) : '/login';

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-1">
          <span className="text-xl font-bold text-primary-600">Cars</span>
          <span className="text-xl font-bold text-gray-900">.az</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/cars" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
            {t('nav.cars')}
          </Link>
          <Link href="/dealers" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
            {t('nav.dealers')}
          </Link>
          <Link href="/account/favorites" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
            {t('favorites.title')}
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href={homeLink}>{user.role === 'BUYER' ? t('account.title') : t('nav.dashboard')}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/cars/create">{t('nav.post')}</Link>
              </Button>
              <Button variant="ghost" size="sm" leftIcon={<LogoutIcon size={15} />} onClick={logout} className="hidden md:inline-flex">
                {t('nav.logout')}
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">{t('nav.login')}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/cars/create">{t('nav.post')}</Link>
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={t('action.cancel')}
            className="md:hidden"
          >
            {menuOpen ? <XIcon size={20} /> : <MenuIcon size={20} />}
          </Button>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-gray-100 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-2">
            <Link href="/cars" className="py-2 text-sm font-medium text-gray-700" onClick={() => setMenuOpen(false)}>
              {t('nav.cars')}
            </Link>
            <Link href="/dealers" className="py-2 text-sm font-medium text-gray-700" onClick={() => setMenuOpen(false)}>
              {t('nav.dealers')}
            </Link>
            <Link href="/account/favorites" className="flex items-center gap-2 py-2 text-sm font-medium text-gray-700" onClick={() => setMenuOpen(false)}>
              <HeartIcon size={16} />
              {t('favorites.title')}
            </Link>
            {user && (
              <Link href={homeLink} className="py-2 text-sm font-medium text-gray-700" onClick={() => setMenuOpen(false)}>
                {user.role === 'BUYER' ? t('account.title') : t('nav.dashboard')}
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
