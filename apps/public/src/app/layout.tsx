import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { AuthProvider } from '@/shared/contexts/AuthContext';
import { FavoritesProvider } from '@/shared/contexts/FavoritesContext';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { NotificationsProvider } from '@/shared/contexts/NotificationsContext';
import { ChunkLoadRecovery } from '@/shared/components/ChunkLoadRecovery';
import { OverlaysProvider } from '@/shared/components/OverlaysProvider';
import { AUTH_HINT_COOKIE } from '@/shared/auth/constants';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { loadLocaleDictionary } from '@cars/shared/i18n/runtime';
import { defaultOgImage, getSiteUrl, SITE_NAME } from '@cars/shared/seo';

/**
 * One Inter instance only — two Inter() calls made Next preload both CSS sets
 * (unused subset files → Chrome "preloaded but not used" warnings).
 * preload:false: subsets still load via @font-face when glyphs are needed; no unused <link preload>.
 */
const inter = Inter({
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  display: 'swap',
  variable: '--font-inter',
  preload: false,
});

const OG_LOCALE: Record<string, string> = {
  az: 'az_AZ',
  en: 'en_US',
  ru: 'ru_RU',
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
    keywords: ['avto', 'avtomobil', 'maşın', 'satış', 'azerbaijan', 'baku', 'avtoline'],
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
  const cookieStore = await cookies();
  const initialAuthHint = cookieStore.has(AUTH_HINT_COOKIE);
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
      <body className={`${inter.className} min-h-screen flex flex-col`} suppressHydrationWarning>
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
          </>
        ) : null}
        <ChunkLoadRecovery />
        <I18nProvider initialLocale={locale} initialDictionary={dictionary}>
          <OverlaysProvider>
            <AuthProvider initialAuthHint={initialAuthHint}>
              <NotificationsProvider>
                <FavoritesProvider>
                  {children}
                </FavoritesProvider>
              </NotificationsProvider>
            </AuthProvider>
          </OverlaysProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
