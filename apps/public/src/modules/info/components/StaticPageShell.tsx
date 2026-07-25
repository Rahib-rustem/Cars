'use client';

import { cn } from '@/design-system';
import { SITE_SUPPORT_EMAIL } from '@cars/shared/seo';
import { useI18n } from '@/shared/contexts/I18nContext';

interface StaticPageShellProps {
  title: string;
  subtitle?: string;
  lastUpdated?: string;
  children: React.ReactNode;
  className?: string;
  wide?: boolean;
  document?: boolean;
}

export function StaticPageShell({
  title,
  subtitle,
  lastUpdated,
  children,
  className,
  wide = false,
  document = false,
}: StaticPageShellProps) {
  const { t } = useI18n();

  return (
    <div className={cn(document ? 'bg-white' : 'bg-gray-50')}>
      <div className={cn('border-b border-gray-100', document ? 'bg-white' : 'bg-white')}>
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          <p className="text-sm text-gray-500">
            {t('footer.support')}:{' '}
            <a href={`mailto:${SITE_SUPPORT_EMAIL}`} className="font-medium text-gray-700 hover:text-primary-600">
              {SITE_SUPPORT_EMAIL}
            </a>
          </p>
          <h1 className="mt-4 text-2xl font-bold text-gray-900 sm:text-[1.75rem]">{title}</h1>
          {subtitle && (
            <p className={cn('mt-2 text-sm text-gray-600', subtitle.startsWith('İstifadəçi') && 'font-medium')}>
              {subtitle}
            </p>
          )}
          {lastUpdated && (
            <p className="mt-4 text-xs text-gray-400">
              {t('page.lastUpdated')}: {lastUpdated}
            </p>
          )}
        </div>
      </div>

      <div className={cn('mx-auto px-4 py-8 sm:px-6', wide ? 'max-w-3xl' : 'max-w-3xl', className)}>
        {children}
      </div>
    </div>
  );
}
