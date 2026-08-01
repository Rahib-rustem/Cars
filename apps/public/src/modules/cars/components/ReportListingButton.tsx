'use client';

import { Button } from '@/design-system';
import { absoluteUrl, SITE_COMPLAINTS_EMAIL } from '@cars/shared/seo';
import { AlertIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';

interface ReportListingButtonProps {
  slug: string;
  className?: string;
}

export function ReportListingButton({ slug, className }: ReportListingButtonProps) {
  const { t, locale } = useI18n();
  const listingUrl = absoluteUrl(localizeHref(locale, `/elanlar/${slug}`));
  const subject = encodeURIComponent(t('listing.report.emailSubject'));
  const body = encodeURIComponent(`${t('listing.report.emailBody')}\n${listingUrl}`);

  return (
    <Button variant="secondary" size="sm" className={className} asChild>
      <a href={`mailto:${SITE_COMPLAINTS_EMAIL}?subject=${subject}&body=${body}`}>
        <AlertIcon size={16} />
        {t('listing.report.action')}
      </a>
    </Button>
  );
}
