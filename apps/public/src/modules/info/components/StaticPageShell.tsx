'use client';

import { cn } from '@/design-system';
import { INFO_PAGE_PATHS, type InfoPageId } from '@cars/shared/info';
import { SITE_SUPPORT_EMAIL } from '@cars/shared/seo';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { Breadcrumbs, type BreadcrumbItem } from '@/shared/components/Breadcrumbs';

interface StaticPageShellProps {
  title: string;
  subtitle?: string;
  lastUpdated?: string;
  children: React.ReactNode;
  className?: string;
  wide?: boolean;
  document?: boolean;
  /** Trail for pages that sit under a real parent (e.g. blog post → blog). */
  breadcrumbs?: BreadcrumbItem[];
  /**
   * A help / legal / about page: shows «Ana səhifə › {title}» (and its BreadcrumbList JSON-LD).
   * Before 2026-11-17 these pages had no trail at all.
   */
  infoPage?: InfoPageId;
  /** Hide support email line (e.g. 404) */
  hideSupport?: boolean;
}

export function StaticPageShell({
  title,
  subtitle,
  lastUpdated,
  children,
  className,
  wide = false,
  document = false,
  breadcrumbs,
  infoPage,
  hideSupport = false,
}: StaticPageShellProps) {
  const { t, locale } = useI18n();
  const crumbs = breadcrumbs?.length
    ? breadcrumbs
    : infoPage
      ? [
          { label: t('nav.home'), href: localizeHref(locale, '/') },
          { label: title, href: localizeHref(locale, INFO_PAGE_PATHS[infoPage]) },
        ]
      : null;

  return (
    <div className={cn(document ? 'bg-white' : 'bg-gray-50')}>
      <div className={cn('border-b border-gray-100', document ? 'bg-white' : 'bg-white')}>
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
          {crumbs ? (
            <Breadcrumbs
              items={crumbs}
              ariaLabel={t('nav.breadcrumb')}
              className="mb-5"
              showHomeIcon={false}
              moreLabel={t('nav.breadcrumbMore')}
            />
          ) : null}
          {!hideSupport && (
            <p className="text-sm text-gray-500">
              {t('footer.support')}:{' '}
              <a
                href={`mailto:${SITE_SUPPORT_EMAIL}`}
                className="font-medium text-gray-700 hover:text-primary-600"
              >
                {SITE_SUPPORT_EMAIL}
              </a>
            </p>
          )}
          <h1
            className={cn(
              'text-2xl font-bold text-gray-900 sm:text-[1.75rem]',
              !hideSupport || crumbs ? 'mt-4' : undefined,
            )}
          >
            {title}
          </h1>
          {subtitle ? (
            <p className={cn('mt-2 text-sm text-gray-600', subtitle.startsWith('İstifadəçi') && 'font-medium')}>
              {subtitle}
            </p>
          ) : null}
          {lastUpdated ? (
            <p className="mt-4 text-xs text-gray-400">
              {t('page.lastUpdated')}: {lastUpdated}
            </p>
          ) : null}
        </div>
      </div>

      <div className={cn('mx-auto px-4 py-8 sm:px-6', wide ? 'max-w-3xl' : 'max-w-3xl', className)}>
        {children}
      </div>
    </div>
  );
}
