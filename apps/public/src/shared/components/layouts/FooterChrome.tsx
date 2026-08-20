import Link from 'next/link';
import { AvtolineLogo } from '@cars/ui/brand';
import {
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
  titleKey: 'footer.company' | 'footer.legal' | 'footer.help' | 'footer.corporate';
  links: FooterLink[];
}[] = [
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
    titleKey: 'footer.help',
    links: [
      { href: '/komek/tez-tez-verilen-suallar', labelKey: 'footer.faq' },
      { href: '/komek/alici-tehlukesizliyi', labelKey: 'footer.safety' },
      { href: '/sehifeler/qaydalar', labelKey: 'footer.postingRules' },
    ],
  },
  {
    titleKey: 'footer.legal',
    links: [
      { href: '/sehifeler/istifade-shertleri', labelKey: 'footer.terms' },
      { href: '/sehifeler/mexfilik', labelKey: 'footer.privacy' },
      { href: '/huquqi/kukiler', labelKey: 'footer.cookies' },
      { href: '/sehifeler/qanunlar', labelKey: 'footer.law' },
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

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
      <path d="M16.7 12.8c0-2.7 2.2-4 2.3-4.1a5 5 0 0 0-3.9-2.1c-1.7-.2-3.2 1-4.1 1-.9 0-2.2-1-3.6-.9a5.4 5.4 0 0 0-4.6 2.8c-2 3.4-.5 8.5 1.4 11.3 1 1.4 2.1 3 3.6 2.9 1.4-.1 2-1 3.7-1s2.2 1 3.7 1c1.5 0 2.5-1.4 3.5-2.8 1.1-1.6 1.5-3.2 1.6-3.3-.1 0-3.6-1.4-3.6-4.8ZM14 4.9A4.8 4.8 0 0 0 15.1 1a4.9 4.9 0 0 0-3.3 1.6 4.6 4.6 0 0 0-1.2 3.7A4 4 0 0 0 14 4.9Z" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-current">
      <path d="m3.8 2.7 10.8 9.2-10.8 9.4c-.5-.4-.8-1-.8-1.8v-15c0-.8.3-1.4.8-1.8Zm12 10.2 2.4 2-10.8 6.2 8.4-8.2Zm3.7-3.2c.9.5 1.5 1.2 1.5 2.2 0 .9-.5 1.7-1.5 2.2l-2.4-2.1 2.4-2.3ZM7.4 2.9l10.8 6.2-2.4 2-8.4-8.2Z" />
    </svg>
  );
}

function SocialIcon({ name }: { name: 'instagram' | 'facebook' | 'youtube' | 'linkedin' }) {
  const paths = {
    instagram: <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none"/></>,
    facebook: <path d="M14 8h3V4h-3c-3.3 0-5 2-5 5v2H6v4h3v7h4v-7h3.2l.8-4h-4V9c0-.7.3-1 1-1Z" />,
    youtube: <><path d="M21 8.2a3 3 0 0 0-2.1-2.1C17 5.5 12 5.5 12 5.5s-5 0-6.9.6A3 3 0 0 0 3 8.2 31 31 0 0 0 2.5 12c0 1.3.1 2.6.5 3.8a3 3 0 0 0 2.1 2.1c1.9.6 6.9.6 6.9.6s5 0 6.9-.6a3 3 0 0 0 2.1-2.1c.4-1.2.5-2.5.5-3.8s-.1-2.6-.5-3.8Z"/><path d="m10 15.5 5-3.5-5-3.5v7Z" className="fill-slate-950 stroke-none"/></>,
    linkedin: <><path d="M6.5 9.5V20M6.5 5.5v.1M10.5 20V9.5M10.5 14a4 4 0 0 1 8 0v6"/></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">{paths[name]}</svg>;
}

/** Static footer chrome — RSC, no client hydration. */
export async function FooterChrome() {
  const t = await getServerT();
  const locale = await getLocale();

  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-primary-600 px-6 py-8 text-white sm:px-10 sm:py-10 lg:px-12">
        <div className="relative z-10 max-w-xl lg:max-w-2xl">
          <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            {t('footer.mobileApp.eyebrow')}
          </span>
          <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">{t('footer.mobileApp.title')}</h2>
          <p className="mt-3 max-w-lg text-sm leading-6 text-white/80 sm:text-base">{t('footer.mobileApp.description')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <div className="flex min-w-40 items-center gap-3 rounded-xl border border-white/20 bg-slate-950/90 px-4 py-2.5 text-white" aria-label={`${t('footer.mobileApp.appStore')} — ${t('footer.comingSoon')}`}>
              <AppleIcon />
              <span><span className="block text-[10px] uppercase tracking-wide text-white/60">{t('footer.comingSoon')}</span><span className="block text-sm font-semibold">{t('footer.mobileApp.appStore')}</span></span>
            </div>
            <div className="flex min-w-40 items-center gap-3 rounded-xl border border-white/20 bg-slate-950/90 px-4 py-2.5 text-white" aria-label={`${t('footer.mobileApp.googlePlay')} — ${t('footer.comingSoon')}`}>
              <PlayIcon />
              <span><span className="block text-[10px] uppercase tracking-wide text-white/60">{t('footer.comingSoon')}</span><span className="block text-sm font-semibold">{t('footer.mobileApp.googlePlay')}</span></span>
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute -bottom-16 right-8 hidden h-64 w-72 lg:block" aria-hidden="true">
          <div className="absolute bottom-0 right-0 h-60 w-36 rotate-6 rounded-[2rem] border-[6px] border-slate-900 bg-white p-2 shadow-2xl">
            <div className="h-full rounded-[1.4rem] bg-gradient-to-b from-primary-50 to-white p-3"><div className="mx-auto h-1 w-10 rounded bg-slate-800"/><div className="mt-8 h-16 rounded-xl bg-primary-100"/><div className="mt-3 grid grid-cols-2 gap-2"><div className="h-12 rounded-lg bg-slate-100"/><div className="h-12 rounded-lg bg-slate-100"/></div></div>
          </div>
          <div className="absolute bottom-4 right-28 h-40 w-56 -rotate-3 rounded-xl border-[6px] border-slate-900 bg-white p-2 shadow-xl">
            <div className="h-full rounded-md bg-gradient-to-br from-slate-50 to-primary-50 p-3"><div className="h-3 w-16 rounded bg-primary-500"/><div className="mt-4 grid grid-cols-3 gap-2"><div className="col-span-2 h-20 rounded bg-white shadow-sm"/><div className="h-20 rounded bg-primary-100"/></div></div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-6">
        <div className="col-span-2">
          <Link
            href={withLocale(locale, '/')}
            className="relative inline-flex items-center before:absolute before:-inset-y-2 before:inset-x-0 before:content-['']"
            aria-label={t('nav.brand')}
          >
            <AvtolineLogo />
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-6 text-gray-500">{t('footer.tagline')}</p>
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{t('footer.social.title')}</p>
            <div className="mt-3 flex gap-2">
              {/* role="img" below: aria-label is only valid on elements whose role supports
                  naming — a bare <span> (role "generic") does not, which Lighthouse's
                  aria-prohibited-attr audit flags. */}
              {(['instagram', 'facebook', 'youtube', 'linkedin'] as const).map((name) => (
                <span key={name} role="img" className="group relative flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-gray-500" aria-label={`${name} — ${t('footer.comingSoon')}`}>
                  <SocialIcon name={name} />
                  <span className="absolute -top-2 right-0 h-2 w-2 rounded-full bg-primary-500" />
                </span>
              ))}
            </div>
            {/* text-gray-500 not -400: see docs/SEO_TODO.md's color-contrast note. */}
            <p className="mt-2 text-xs text-gray-500">{t('footer.social.comingSoon')}</p>
          </div>
        </div>

        {FOOTER_GROUPS.map((group) => (
          <div key={group.titleKey}>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{t(group.titleKey)}</p>
            <ul className="mt-4 flex flex-col gap-2.5">
              {group.links.map((link) => (
                <li key={link.href}>
                  {/* block + py-2: real (not pseudo) box growth — safe here since siblings
                      reflow around it, unlike an overlapping invisible hit-area would risk
                      between tightly stacked links. See docs/SEO_TODO.md's tap-target audit. */}
                  <Link href={withLocale(locale, link.href)} className="block py-2 text-sm text-gray-600 transition-colors hover:text-primary-600">
                    {t(link.labelKey)}
                  </Link>
                </li>
              ))}
            </ul>
            {group.titleKey === 'footer.corporate' && (
              // text-primary-700 not -600: see docs/SEO_TODO.md's color-contrast note.
              <a href={`mailto:${SITE_BUSINESS_EMAIL}`} className="mt-4 block break-all text-sm font-medium text-primary-700 hover:text-primary-800">
                {SITE_BUSINESS_EMAIL}
              </a>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
