import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/shared/contexts/AuthContext';
import { FavoritesProvider } from '@/shared/contexts/FavoritesContext';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { OverlaysProvider } from '@/shared/components/OverlaysProvider';
import { getSiteUrl, SITE_NAME } from '@cars/shared/seo';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

export const metadata: Metadata = {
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
    locale: 'az_AZ',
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col font-sans" suppressHydrationWarning>
        <I18nProvider>
          <OverlaysProvider>
            <AuthProvider>
              <FavoritesProvider>
                {children}
              </FavoritesProvider>
            </AuthProvider>
          </OverlaysProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
