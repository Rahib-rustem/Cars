import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/shared/contexts/AuthContext';
import { FavoritesProvider } from '@/shared/contexts/FavoritesContext';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { NotificationsProvider } from '@/shared/contexts/NotificationsContext';
import { OverlaysProvider } from '@/shared/components/OverlaysProvider';
import { AUTH_HINT_COOKIE } from '@/shared/auth/constants';
import { getLocale } from '@/shared/i18n/getLocale';
import { getSiteUrl, SITE_NAME } from '@cars/shared/seo';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

const OG_LOCALE: Record<string, string> = {
  az: 'az_AZ',
  en: 'en_US',
  ru: 'ru_RU',
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default: `${SITE_NAME} — Avtomobil alqı-satqısı`,
      template: `%s | ${SITE_NAME}`,
    },
    description:
      'Azərbaycanda ən böyük avtomobil elanları platforması. Doğrulanmış salonlar, AI qiymət analizi, asan axtarış.',
    keywords: ['avto', 'avtomobil', 'maşın', 'satış', 'azerbaijan', 'baku', 'salon'],
    openGraph: {
      type: 'website',
      locale: OG_LOCALE[locale] ?? 'az_AZ',
      siteName: SITE_NAME,
      url: getSiteUrl(),
    },
    twitter: {
      card: 'summary_large_image',
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const initialAuthHint = cookieStore.has(AUTH_HINT_COOKIE);
  const locale = await getLocale();

  return (
    <html lang={locale} className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col font-sans" suppressHydrationWarning>
        <I18nProvider initialLocale={locale}>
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
