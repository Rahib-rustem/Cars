import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { AuthProvider } from '@/shared/contexts/AuthContext';
import { FavoritesProvider } from '@/shared/contexts/FavoritesContext';
import { CatalogFilterSheetProvider } from '@/shared/contexts/CatalogFilterSheetContext';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { NotificationsProvider } from '@/shared/contexts/NotificationsContext';
import { ChunkLoadRecovery } from '@/shared/components/ChunkLoadRecovery';
import { WebVitalsReporter } from '@/shared/components/WebVitalsReporter';
import { OverlaysProvider } from '@/shared/components/OverlaysProvider';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { loadLocaleDictionary } from '@cars/shared/i18n/runtime';
import { defaultOgImage, getSiteUrl, SITE_NAME } from '@cars/shared/seo';

/**
 * One Inter instance only — two Inter() calls made Next preload both CSS sets
 * (unused subset files → Chrome "preloaded but not used" warnings).
 * preload:true is safe here since this is the site's only font instance, used
 * on every page via --font-inter (font-sans) — measured (Lighthouse) as the
 * fix for a real CLS regression: without preload, the font is discovered only
 * after CSS parse, arrives late, and reflows the page (footer text reflow).
 */
const inter = Inter({
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  display: 'swap',
  variable: '--font-inter',
  preload: true,
});

const OG_LOCALE: Record<string, string> = {
  az: 'az_AZ',
  en: 'en_US',
  ru: 'ru_RU',
};

/** Real Azerbaijani-market search intent per locale, not literal translations of each other. */
const KEYWORDS_BY_LOCALE: Record<string, string[]> = {
  az: [
    'avtomobil elanları',
    'avtomobil satışı',
    'ikinci əl avtomobil',
    'yeni və işlənmiş avtomobil',
    'avtomobil bazarı Azərbaycan',
    'Bakıda avtomobil satışı',
    'avtomobil almaq və satmaq',
    'kredit ilə avtomobil',
    'Avtoline',
  ],
  ru: [
    'объявления об автомобилях',
    'купить автомобиль',
    'продажа автомобилей',
    'автомобильный рынок Азербайджан',
    'автомобили в Баку',
    'новые и б/у автомобили',
    'купля-продажа авто',
    'Avtoline',
  ],
  en: [
    'car listings Azerbaijan',
    'buy a car in Baku',
    'used cars for sale',
    'new and used cars',
    'Azerbaijan car marketplace',
    'sell your car online',
    'Avtoline',
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getServerT(locale);
  const og = defaultOgImage(t('home.meta.title'));
  const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default: t('home.meta.title'),
      template: `%s | ${SITE_NAME}`,
    },
    description: t('home.meta.description'),
    keywords: KEYWORDS_BY_LOCALE[locale] ?? KEYWORDS_BY_LOCALE.az,
    applicationName: SITE_NAME,
    manifest: '/manifest.webmanifest',
    openGraph: {
      type: 'website',
      locale: OG_LOCALE[locale] ?? 'az_AZ',
      siteName: SITE_NAME,
      url: getSiteUrl(),
      title: t('home.meta.title'),
      description: t('home.meta.description'),
      images: [og],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('home.meta.title'),
      description: t('home.meta.description'),
      images: [og.url],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    },
    ...(googleVerification
      ? { verification: { google: googleVerification } }
      : {}),
  };
}

function mediaPreconnectOrigin(): string | null {
  const media =
    process.env.NEXT_PUBLIC_CATALOG_ICON_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.trim();
  if (!media) return null;
  try {
    return new URL(media).origin;
  } catch {
    return null;
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // No cookies() read here — AuthProvider resolves the real session client-side (see its
  // own comment). This keeps the shell free of a per-visitor server API that would force
  // the whole site into dynamic (uncacheable) rendering.
  const locale = await getLocale();
  const dictionary = await loadLocaleDictionary(locale);
  const mediaOrigin = mediaPreconnectOrigin();
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

  return (
    <html lang={locale} className={inter.variable} suppressHydrationWarning>
      {mediaOrigin ? (
        <head>
          <link rel="preconnect" href={mediaOrigin} crossOrigin="anonymous" />
          <link rel="dns-prefetch" href={mediaOrigin} />
        </head>
      ) : null}
      {/* min-h-dvh not min-h-screen: 100vh is static and doesn't track the real visible
          viewport on mobile — opening the keyboard or the address bar hiding/showing left
          the body's min-height stale, causing a visible grow/shrink + scrollbar flicker on
          any touch. dvh recalculates live. */}
      <body className={`${inter.className} min-h-dvh flex flex-col`} suppressHydrationWarning>
        {gaId ? (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga4-init" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${gaId}');
              `}
            </Script>
            <WebVitalsReporter />
          </>
        ) : null}
        <ChunkLoadRecovery />
        <I18nProvider initialLocale={locale} initialDictionary={dictionary}>
          <OverlaysProvider>
            <AuthProvider>
              <NotificationsProvider>
                <FavoritesProvider>
                  <CatalogFilterSheetProvider>
                    {children}
                  </CatalogFilterSheetProvider>
                </FavoritesProvider>
              </NotificationsProvider>
            </AuthProvider>
          </OverlaysProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
