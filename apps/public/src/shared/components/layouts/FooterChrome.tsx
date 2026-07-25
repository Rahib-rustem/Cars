import Link from 'next/link';
import { AvtolineLogo } from '@cars/ui/brand';
import { SITE_SUPPORT_EMAIL } from '@cars/shared/seo';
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
    | 'footer.orderTips'
    | 'footer.cookies'
    | 'footer.safety';
}

const FOOTER_GROUPS: {
  titleKey: 'footer.company' | 'footer.legal' | 'footer.help' | null;
  links: FooterLink[];
}[] = [
  {
    titleKey: 'footer.legal',
    links: [
      { href: '/pages/rules', labelKey: 'footer.postingRules' },
      { href: '/pages/terms-and-conditions', labelKey: 'footer.terms' },
      { href: '/pages/privacy', labelKey: 'footer.privacy' },
      { href: '/legal/cookies', labelKey: 'footer.cookies' },
      { href: '/pages/law', labelKey: 'footer.law' },
    ],
  },
  {
    titleKey: 'footer.help',
    links: [
      { href: '/help/popular_questions', labelKey: 'footer.faq' },
      { href: '/pages/order-recommendations', labelKey: 'footer.orderTips' },
      { href: '/help/safety', labelKey: 'footer.safety' },
    ],
  },
  {
    titleKey: 'footer.company',
    links: [
      { href: '/about', labelKey: 'footer.about' },
      { href: '/contact', labelKey: 'footer.contact' },
    ],
  },
];

/** Static footer chrome — RSC, no client hydration. */
export async function FooterChrome() {
  const t = await getServerT();

  return (
    <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
      <div className="lg:col-span-2">
        <Link href="/" className="inline-flex items-center" aria-label={t('nav.brand')}>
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
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              {t(group.titleKey)}
            </p>
          )}
          <ul className={group.titleKey ? 'mt-4 flex flex-col gap-2.5' : 'flex flex-col gap-2.5'}>
            {group.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-gray-600 transition-colors hover:text-primary-600"
                >
                  {t(link.labelKey)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
