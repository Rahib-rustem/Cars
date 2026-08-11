import Link from 'next/link';
import { AvtolineLogo } from '@cars/ui/brand';
import {
  SITE_SUPPORT_EMAIL,
  SITE_BUSINESS_EMAIL,
  PATH_DEALERS_HELP,
  PATH_IMPORTER_HELP,
  withLocale,
} from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';

interface FooterLink {
  href: string;
  labelKey:
    | 'footer.about'
    | 'footer.contact'
    | 'footer.faq'
    | 'footer.terms'
    | 'footer.privacy'
    | 'footer.law'
    | 'footer.postingRules'
    | 'footer.cookies'
    | 'footer.safety'
    | 'footer.resources'
    | 'footer.blog'
    | 'footer.dealersHelp'
    | 'footer.importerHelp'
    | 'footer.businessApply';
}

const FOOTER_GROUPS: {
  titleKey: 'footer.company' | 'footer.legal' | 'footer.help' | 'footer.corporate' | null;
  links: FooterLink[];
}[] = [
  {
    titleKey: 'footer.legal',
    links: [
      { href: '/sehifeler/qaydalar', labelKey: 'footer.postingRules' },
      { href: '/sehifeler/istifade-shertleri', labelKey: 'footer.terms' },
      { href: '/sehifeler/mexfilik', labelKey: 'footer.privacy' },
      { href: '/huquqi/kukiler', labelKey: 'footer.cookies' },
      { href: '/sehifeler/qanunlar', labelKey: 'footer.law' },
    ],
  },
  {
    titleKey: 'footer.help',
    links: [
      { href: '/komek/tez-tez-verilen-suallar', labelKey: 'footer.faq' },
      { href: '/komek/alici-tehlukesizliyi', labelKey: 'footer.safety' },
    ],
  },
  {
    titleKey: 'footer.company',
    links: [
      { href: '/haqqimizda', labelKey: 'footer.about' },
      { href: '/elaqe', labelKey: 'footer.contact' },
      { href: '/bloq', labelKey: 'footer.blog' },
      { href: '/sehifeler/resurslar', labelKey: 'footer.resources' },
    ],
  },
  {
    titleKey: 'footer.corporate',
    links: [
      { href: PATH_DEALERS_HELP, labelKey: 'footer.dealersHelp' },
      { href: PATH_IMPORTER_HELP, labelKey: 'footer.importerHelp' },
      { href: '/account/business', labelKey: 'footer.businessApply' },
    ],
  },
];

/** Static footer chrome — RSC, no client hydration. */
export async function FooterChrome() {
  const t = await getServerT();
  const locale = await getLocale();

  return (
    <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-6">
      <div className="lg:col-span-2">
        <Link
          href={withLocale(locale, '/')}
          className="inline-flex items-center"
          aria-label={t('nav.brand')}
        >
          <AvtolineLogo />
        </Link>
        <p className="mt-3 max-w-xs text-sm text-gray-500">{t('footer.tagline')}</p>
        <p className="mt-4 text-sm text-gray-600">
          {t('footer.support')}:{' '}
          <a href={`mailto:${SITE_SUPPORT_EMAIL}`} className="font-medium hover:text-primary-600">
            {SITE_SUPPORT_EMAIL}
          </a>
        </p>
      </div>

      {FOOTER_GROUPS.map((group, idx) => (
        <div key={group.titleKey ?? `browse-${idx}`}>
          {group.titleKey && (
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              {t(group.titleKey)}
            </p>
          )}
          <ul className={group.titleKey ? 'mt-4 flex flex-col gap-2.5' : 'flex flex-col gap-2.5'}>
            {group.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={withLocale(locale, link.href)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-gray-600 transition-colors hover:text-primary-600"
                >
                  {t(link.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
          {group.titleKey === 'footer.corporate' && (
            <p className="mt-2.5 text-sm text-gray-600">
              {t('footer.business')}:{' '}
              <a
                href={`mailto:${SITE_BUSINESS_EMAIL}`}
                className="font-medium hover:text-primary-600"
              >
                {SITE_BUSINESS_EMAIL}
              </a>
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
