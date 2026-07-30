'use client';

import { useEffect } from 'react';
import { SITE_NAME } from '@cars/shared/seo';
import './globals.css';

/**
 * Last-resort boundary — only fires when the ROOT layout itself throws (e.g. a provider
 * blows up), so it can't rely on anything that layout normally supplies: no I18nProvider
 * (no useI18n), no Navbar/Footer, no --font-inter CSS variable. Re-imports globals.css
 * directly and renders its own <html>/<body> since it fully replaces the root layout —
 * per Next.js's app-router error boundary contract. Hardcoded Azerbaijani (the site's
 * default locale) since there's no i18n context left to read from.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  if (process.env.NODE_ENV !== 'production') {
    return (
      <html lang="az">
        <body className="bg-gray-50">
          <pre className="overflow-auto whitespace-pre-wrap p-6 font-mono text-sm text-red-700">
            {error.stack ?? error.message}
          </pre>
        </body>
      </html>
    );
  }

  return (
    <html lang="az">
      <body className="flex min-h-screen flex-col items-center justify-center gap-3 bg-gray-50 px-4 text-center font-sans">
        <p className="text-lg font-bold text-gray-900">{SITE_NAME}</p>
        <p className="text-6xl font-bold text-gray-200">500</p>
        <h1 className="text-xl font-bold text-gray-900">Nəsə səhv getdi</h1>
        <p className="max-w-sm text-sm text-gray-600">
          Səhifə yüklənərkən gözlənilməz xəta baş verdi. Yenidən cəhd edin.
        </p>
        <div className="mt-2 flex gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
          >
            Yenidən cəhd et
          </button>
          {/* Plain <a>, not next/link: the whole app tree (including router context) may be
              what's broken here, so a full page reload is the one navigation that's guaranteed
              to work. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Ana səhifə
          </a>
        </div>
        {error.digest ? (
          <p className="mt-4 text-xs text-gray-400">Xəta kodu: {error.digest}</p>
        ) : null}
      </body>
    </html>
  );
}
